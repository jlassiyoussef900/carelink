import type { AuthUser } from '../src/common/current-user.js';
import type { Prisma, Role } from '../src/generated/prisma/client.js';
import { useRolledBack } from './rolled-back.js';
import { startApi } from './start-api.js';

const anyId = '01a27b13-0000-7000-8000-000000000000';

const routes: [method: 'get' | 'patch' | 'post', path: string][] = [
  ['get', '/admin/doctors'],
  ['patch', `/admin/doctors/${anyId}/verification`],
  ['get', '/admin/users'],
  ['patch', `/admin/users/${anyId}/status`],
  ['post', '/admin/secretaries'],
  ['post', '/admin/specialties'],
  ['post', '/admin/cities'],
  ['get', '/admin/insights'],
  ['get', '/admin/history'],
];

describe('admin access', () => {
  it.each(routes)('keeps %s %s for admins', async (method, path) => {
    await (await startApi({}))[method](path).expect(401);
    for (const role of ['patient', 'doctor', 'secretary'] as const) {
      const api = await startApi({}, { id: anyId, roles: [role] });
      await api[method](path).send({}).expect(403);
    }
  });

  it('checks what is sent', async () => {
    const admin = await startApi({}, { id: anyId, roles: ['admin'] });
    await admin.get('/admin/doctors?status=unknown').expect(400);
    await admin.get('/admin/doctors?page=2').expect(400);
    await admin.get('/admin/users?role=nurse').expect(400);
    await admin.get('/admin/users?page=0').expect(400);
    await admin
      .patch(`/admin/doctors/${anyId}/verification`)
      .send({ status: 'pending' })
      .expect(400);
    await admin
      .patch('/admin/doctors/1/verification')
      .send({ status: 'verified' })
      .expect(400);
    await admin
      .patch(`/admin/users/${anyId}/status`)
      .send({ status: 'deleted' })
      .expect(400);
    const secretary = {
      firstName: 'A',
      lastName: 'B',
      email: 'a@test.invalid',
      password: 'short',
    };
    await admin.post('/admin/secretaries').send(secretary).expect(400);
    await admin
      .post('/admin/secretaries')
      .send({ ...secretary, password: 'long-enough', role: 'admin' })
      .expect(400);
    await admin.post('/admin/specialties').send({ name: '  ' }).expect(400);
    await admin.post('/admin/cities').send({ name: 'X' }).expect(400);
  });

  it("doesn't let an admin suspend themselves", async () => {
    const admin = await startApi({}, { id: anyId, roles: ['admin'] });
    await admin
      .patch(`/admin/users/${anyId}/status`)
      .send({ status: 'suspended' })
      .expect(403);
  });
});

describe.skipIf(!process.env.DATABASE_URL)('admin', () => {
  const rolledBack = useRolledBack();
  const password = 'CareLink-test-1';

  async function setup(tx: Prisma.TransactionClient) {
    const tag = crypto.randomUUID();
    const account = (role: Role) => ({
      email: `${crypto.randomUUID()}@test.invalid`,
      passwordHash: 'x',
      firstName: 'Test',
      lastName: tag,
      roles: { create: { role } },
    });
    const admin = await tx.user.create({ data: account('admin') });
    const specialty = await tx.specialty.create({ data: { name: tag } });
    const city = await tx.city.create({
      data: { name: tag, governorate: tag },
    });
    const doctor = await tx.doctorProfile.create({
      data: {
        licenseNumber: tag,
        specialty: { connect: { id: specialty.id } },
        city: { connect: { id: city.id } },
        user: { create: account('doctor') },
      },
      include: { user: true },
    });
    const user: AuthUser = { id: admin.id, roles: ['admin'] };
    return { tag, admin, doctor, specialty, api: await startApi(tx, user) };
  }

  it('verifies a doctor, who then appears in the search and is told once', () =>
    rolledBack(async (tx) => {
      const { tag, admin, doctor, api } = await setup(tx);
      const search = await startApi(tx);
      const found = async () =>
        (await search.get(`/doctors?q=${tag}`).expect(200)).body.total;

      const pending = await api.get('/admin/doctors').expect(200);
      expect(pending.body.map((row: { id: string }) => row.id)).toContain(
        doctor.id,
      );
      expect(await found()).toBe(0);

      const path = `/admin/doctors/${doctor.id}/verification`;
      const res = await api
        .patch(path)
        .send({ status: 'verified' })
        .expect(200);
      expect(res.body).toMatchObject({
        id: doctor.id,
        verificationStatus: 'verified',
        licenseNumber: tag,
        user: { email: doctor.user.email },
      });
      // The same status again changes nothing.
      await api.patch(path).send({ status: 'verified' }).expect(200);
      expect(await found()).toBe(1);

      const notes = await tx.notification.findMany({
        where: { userId: doctor.userId },
      });
      expect(notes.map((note) => note.type)).toEqual(['doctor_verified']);
      const logs = await tx.auditLog.findMany({ where: { actorId: admin.id } });
      expect(logs).toMatchObject([
        {
          action: 'doctor.verified',
          resourceType: 'doctor_profile',
          resourceId: doctor.id,
        },
      ]);

      const verified = await api
        .get('/admin/doctors?status=verified')
        .expect(200);
      expect(verified.body.map((row: { id: string }) => row.id)).toContain(
        doctor.id,
      );

      // Withdrawing it hides the doctor again.
      await api.patch(path).send({ status: 'rejected' }).expect(200);
      expect(await found()).toBe(0);
      const types = await tx.notification.findMany({
        where: { userId: doctor.userId },
        orderBy: { createdAt: 'asc' },
      });
      expect(types.map((note) => note.type)).toEqual([
        'doctor_verified',
        'doctor_rejected',
      ]);
    }));

  it('answers 404 for an unknown doctor or user', () =>
    rolledBack(async (tx) => {
      const { api } = await setup(tx);
      await api
        .patch(`/admin/doctors/${anyId}/verification`)
        .send({ status: 'verified' })
        .expect(404);
      await api
        .patch(`/admin/users/${anyId}/status`)
        .send({ status: 'suspended' })
        .expect(404);
    }));

  it('finds users by words and role, 20 per page', () =>
    rolledBack(async (tx) => {
      const { tag, doctor, admin, api } = await setup(tx);
      const byTag = await api.get(`/admin/users?q=${tag}`).expect(200);
      expect(byTag.body).toMatchObject({ total: 2, page: 1, pageSize: 20 });

      const doctors = await api
        .get(`/admin/users?q=test ${tag}&role=doctor`)
        .expect(200);
      expect(doctors.body.items).toEqual([
        expect.objectContaining({
          id: doctor.userId,
          roles: ['doctor'],
          status: 'active',
        }),
      ]);
      expect(doctors.body.items[0]).not.toHaveProperty('passwordHash');

      const byEmail = await api
        .get(`/admin/users?q=${admin.email!.slice(0, 20)}`)
        .expect(200);
      expect(byEmail.body.items.map((u: { id: string }) => u.id)).toEqual([
        admin.id,
      ]);

      // `%` is a letter, not a wildcard.
      const none = await api.get(`/admin/users?q=${tag}%25`).expect(200);
      expect(none.body.total).toBe(0);
    }));

  it('suspends and reactivates a user, who can then log in again', () =>
    rolledBack(async (tx) => {
      const { admin, api } = await setup(tx);
      const created = await api
        .post('/admin/secretaries')
        .send({
          firstName: ' Salma ',
          lastName: 'Test',
          email: ` Salma.${crypto.randomUUID()}@Test.invalid `,
          password,
        })
        .expect(201);
      const { id, email } = created.body as { id: string; email: string };
      expect(email).toBe(email.trim().toLowerCase());
      expect(created.body).toMatchObject({
        firstName: 'Salma',
        roles: ['secretary'],
        status: 'active',
      });
      expect(created.body).not.toHaveProperty('passwordHash');

      const visitor = await startApi(tx);
      const login = () => visitor.post('/auth/login').send({ email, password });
      await login().expect(200);

      const path = `/admin/users/${id}/status`;
      await api.patch(path).send({ status: 'suspended' }).expect(200);
      await login().expect(401);
      await api.patch(path).send({ status: 'active' }).expect(200);
      await login().expect(200);

      const logs = await tx.auditLog.findMany({
        where: { actorId: admin.id },
        orderBy: { createdAt: 'asc' },
      });
      expect(logs.map((log) => log.action)).toEqual([
        'secretary.created',
        'user.suspended',
        'user.reactivated',
      ]);
    }));

  it('creates a secretary that a doctor can link, and refuses a taken email', () =>
    rolledBack(async (tx) => {
      const { doctor, api } = await setup(tx);
      const email = `${crypto.randomUUID()}@test.invalid`;
      const body = { firstName: 'A', lastName: 'B', email, password };
      await api.post('/admin/secretaries').send(body).expect(201);
      await api.post('/admin/secretaries').send(body).expect(409);
      await api
        .post('/admin/secretaries')
        .send({ ...body, email: doctor.user.email })
        .expect(409);

      const asDoctor = await startApi(tx, {
        id: doctor.userId,
        roles: ['doctor'],
      });
      await asDoctor
        .post('/doctors/me/secretaries')
        .send({ email })
        .expect(201);
    }));

  it('adds specialties and cities once', () =>
    rolledBack(async (tx) => {
      const { tag, api } = await setup(tx);
      const name = `${tag}-new`;
      const specialty = await api
        .post('/admin/specialties')
        .send({ name, nameAr: '' })
        .expect(201);
      expect(specialty.body).toMatchObject({ name, nameAr: null });
      await api.post('/admin/specialties').send({ name }).expect(409);
      const capitals = name.toUpperCase();
      await api.post('/admin/specialties').send({ name: capitals }).expect(409);

      const city = { name, governorate: tag };
      await api.post('/admin/cities').send(city).expect(201);
      await api.post('/admin/cities').send(city).expect(409);
      await api
        .post('/admin/cities')
        .send({ name: capitals, governorate: tag.toUpperCase() })
        .expect(409);
      await api
        .post('/admin/cities')
        .send({ name, governorate: 'Ailleurs' })
        .expect(201);
      // Same name in another governorate is another city.
      await api
        .post('/admin/cities')
        .send({ ...city, governorate: `${tag}-2` })
        .expect(201);

      const listed = await (await startApi(tx)).get('/specialties').expect(200);
      expect(listed.body.map((s: { name: string }) => s.name)).toContain(name);
    }));
});
