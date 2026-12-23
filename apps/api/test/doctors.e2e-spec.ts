import type { Prisma } from '../src/generated/prisma/client.js';
import { useRolledBack } from './rolled-back.js';
import { startApi } from './start-api.js';

const anyId = '01a27b13-0000-7000-8000-000000000000';

describe('doctor profile access', () => {
  it.each(['get', 'put'] as const)(
    '%s /doctors/me needs a login',
    async (verb) => {
      const api = await startApi({});
      await api[verb]('/doctors/me').expect(401);
    },
  );

  it.each(['get', 'put'] as const)(
    '%s /doctors/me is refused to a patient',
    async (verb) => {
      const api = await startApi({}, { id: anyId, roles: ['patient'] });
      await api[verb]('/doctors/me').expect(403);
    },
  );

  it.each([
    ['a missing licence number', { specialtyId: 1, cityId: 1 }],
    [
      'a specialty that is not a number',
      { specialtyId: 'x', cityId: 1, licenseNumber: 'TN-1' },
    ],
    [
      'an attempt to verify oneself',
      {
        specialtyId: 1,
        cityId: 1,
        licenseNumber: 'TN-1',
        verificationStatus: 'verified',
      },
    ],
  ])('rejects %s', async (_, body) => {
    const api = await startApi({}, { id: anyId, roles: ['doctor'] });
    await api.put('/doctors/me').send(body).expect(400);
  });

  it('rejects an id that is not a UUID', async () => {
    const api = await startApi({});
    await api.get('/doctors/123').expect(400);
  });
});

describe.skipIf(!process.env.DATABASE_URL)('doctor profiles', () => {
  const rolledBack = useRolledBack();

  async function setup(tx: Prisma.TransactionClient) {
    const name = crypto.randomUUID();
    const city = await tx.city.create({ data: { name, governorate: name } });
    const specialty = await tx.specialty.create({ data: { name } });
    const login = async () => {
      const user = await tx.user.create({
        data: {
          email: `${crypto.randomUUID()}@test.invalid`,
          passwordHash: 'x',
          firstName: 'Test',
          lastName: 'Doctor',
          roles: { create: { role: 'doctor' } },
        },
      });
      const api = await startApi(tx, { id: user.id, roles: ['doctor'] });
      return { user, api };
    };
    const body = {
      cityId: city.id,
      specialtyId: specialty.id,
      licenseNumber: `T-${name}`.toUpperCase(),
      bio: 'Bonjour',
      clinicAddress: null,
    };
    return { ...(await login()), login, body };
  }

  it('creates a profile that stays private until an admin verifies it', () =>
    rolledBack(async (tx) => {
      const { api, body } = await setup(tx);
      await api.get('/doctors/me').expect(404);

      const { body: saved } = await api
        .put('/doctors/me')
        .send(body)
        .expect(200);
      expect(saved).toMatchObject({
        firstName: 'Test',
        bio: 'Bonjour',
        verificationStatus: 'pending',
      });
      await api.get('/doctors/me').expect(200, saved);
      await api.get(`/doctors/${saved.id}`).expect(404);

      await tx.doctorProfile.update({
        where: { id: saved.id },
        data: { verificationStatus: 'verified' },
      });
      const { body: shown } = await api.get(`/doctors/${saved.id}`).expect(200);
      expect(Object.keys(shown).sort()).toEqual([
        'bio',
        'city',
        'clinic',
        'clinicAddress',
        'consultationTypes',
        'firstName',
        'id',
        'languages',
        'lastName',
        'photoId',
        'specialty',
      ]);
    }));

  it('saves the languages and consultation types once each', () =>
    rolledBack(async (tx) => {
      const { api, body } = await setup(tx);
      const { body: first } = await api.put('/doctors/me').send(body);
      expect(first).toMatchObject({
        languages: [],
        consultationTypes: ['clinic'],
      });
      const { body: saved } = await api
        .put('/doctors/me')
        .send({
          ...body,
          languages: ['it', 'ar', 'it'],
          consultationTypes: ['home', 'clinic'],
        })
        .expect(200);
      expect(saved).toMatchObject({
        languages: ['it', 'ar'],
        consultationTypes: ['home', 'clinic'],
      });
      for (const wrong of [
        { languages: ['xx'] },
        { consultationTypes: [] },
        { consultationTypes: ['video'] },
      ]) {
        await api
          .put('/doctors/me')
          .send({ ...body, ...wrong })
          .expect(400);
      }
    }));

  it('hides a verified doctor whose account is suspended', () =>
    rolledBack(async (tx) => {
      const { api, body, user } = await setup(tx);
      const { body: saved } = await api.put('/doctors/me').send(body);
      await tx.user.update({
        where: { id: user.id },
        data: {
          status: 'suspended',
          doctorProfile: { update: { verificationStatus: 'verified' } },
        },
      });
      await api.get(`/doctors/${saved.id}`).expect(404);
    }));

  it('keeps the approval for a new bio, but not for a new licence number', () =>
    rolledBack(async (tx) => {
      const { api, body, user } = await setup(tx);
      await api.put('/doctors/me').send(body).expect(200);
      await tx.doctorProfile.update({
        where: { userId: user.id },
        data: { verificationStatus: 'verified' },
      });
      const save = async (change: object) => {
        const response = await api
          .put('/doctors/me')
          .send({ ...body, ...change });
        return response.body.verificationStatus;
      };
      expect(await save({ bio: 'Nouveau' })).toBe('verified');
      expect(await save({ licenseNumber: `${body.licenseNumber}-B` })).toBe(
        'pending',
      );
    }));

  it("refuses another doctor's licence number", () =>
    rolledBack(async (tx) => {
      const { api, body, login } = await setup(tx);
      await api.put('/doctors/me').send(body).expect(200);
      const other = await login();
      await other.api
        .put('/doctors/me')
        .send({ ...body, licenseNumber: body.licenseNumber.toLowerCase() })
        .expect(409);
    }));

  it('refuses a specialty that does not exist', () =>
    rolledBack(async (tx) => {
      const { api, body } = await setup(tx);
      await api
        .put('/doctors/me')
        .send({ ...body, specialtyId: 2_000_000_000 })
        .expect(400);
    }));

  it('lists specialties and cities', () =>
    rolledBack(async (tx) => {
      const { api, body } = await setup(tx);
      const specialties = await api.get('/specialties').expect(200);
      const cities = await api.get('/cities').expect(200);
      const ids = (rows: { id: number }[]) => rows.map((row) => row.id);
      expect(ids(specialties.body)).toContain(body.specialtyId);
      expect(ids(cities.body)).toContain(body.cityId);
    }));
});
