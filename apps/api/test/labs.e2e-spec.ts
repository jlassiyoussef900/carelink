import type { AuthUser } from '../src/common/current-user.js';
import type { Prisma, Role } from '../src/generated/prisma/client.js';
import { useRolledBack } from './rolled-back.js';
import { startApi } from './start-api.js';

const anId = crypto.randomUUID();
const pdf = Buffer.from('%PDF-1.4\n% fake lab result\n%%EOF\n');

describe('lab requests', () => {
  it('keeps each route for its role', async () => {
    const nobody = await startApi({});
    await nobody.get('/labs/mine').expect(401);
    await nobody.get('/labs/allowed').expect(401);
    const patient = await startApi({}, { id: anId, roles: ['patient'] });
    await patient.get('/labs/mine').expect(403);
    await patient.get(`/labs/${anId}/manage`).expect(403);
    await patient.post(`/labs/${anId}/results`).expect(403);
    await patient.post('/labs').send({}).expect(403);
    const lab = await startApi({}, { id: anId, roles: ['lab'] });
    await lab.get('/labs/allowed').expect(403);
    await lab.put(`/labs/${anId}/allow`).expect(403);
    await lab.get('/labs/not-an-id').expect(400);
  });

  it.each([
    { services: [{ name: 'NFS', price: -1, delayDays: 1 }] },
    { services: [{ name: 'NFS', price: 1.0001, delayDays: 1 }] },
    { services: [{ name: 'NFS', price: null, delayDays: 61 }] },
    {
      services: [
        { name: 'NFS', price: null, delayDays: null },
        { name: 'nfs', price: null, delayDays: null },
      ],
    },
  ])('refuses the services %j', async (body) => {
    const lab = await startApi({}, { id: anId, roles: ['lab'] });
    await lab.put(`/labs/${anId}/services`).send(body).expect(400);
  });
});

describe.skipIf(!process.env.DATABASE_URL)('labs', () => {
  const rolledBack = useRolledBack();

  async function setup(tx: Prisma.TransactionClient) {
    const name = crypto.randomUUID();
    const account = (role: Role, lastName: string) => ({
      email: `${crypto.randomUUID()}@test.invalid`,
      passwordHash: 'x',
      firstName: 'Test',
      lastName,
      roles: { create: { role } },
    });
    const city = await tx.city.create({ data: { name, governorate: name } });
    const newLab = async (labName: string) => {
      const lab = await tx.lab.create({
        data: { name: labName, cityId: city.id, address: '1 rue Test' },
      });
      const user = await tx.user.create({
        data: {
          ...account('lab', labName),
          labs: { create: { labId: lab.id } },
        },
      });
      return { lab, user };
    };
    const newPatient = (lastName: string) =>
      tx.patientProfile.create({
        data: {
          dateOfBirth: new Date('1990-05-01'),
          user: { create: account('patient', lastName) },
        },
      });
    const as = (id: string, role: Role) =>
      startApi(tx, { id, roles: [role] } satisfies AuthUser);
    return { city, newLab, newPatient, as };
  }
  const send = (
    api: Awaited<ReturnType<typeof startApi>>,
    labId: string,
    body: Record<string, string>,
    file: Buffer = pdf,
  ) => {
    const request = api
      .post(`/labs/${labId}/results`)
      .attach('file', file, 'r');
    for (const [key, value] of Object.entries(body)) request.field(key, value);
    return request;
  };

  it('sends a result only to a patient who allows the lab', () =>
    rolledBack(async (tx) => {
      const { newLab, newPatient, as } = await setup(tx);
      const { lab, user } = await newLab('Labo Test');
      const sami = await newPatient('Sami');
      const other = await newPatient('Other');
      const labApi = await as(user.id, 'lab');
      const samiApi = await as(sami.userId, 'patient');
      const result = { patientId: sami.id, title: 'Glycémie' };

      // Not allowed yet: the same 404 as an unknown patient.
      await send(labApi, lab.id, result).expect(404);
      await send(labApi, lab.id, { ...result, patientId: anId }).expect(404);
      let manage = await labApi.get(`/labs/${lab.id}/manage`).expect(200);
      expect(manage.body.patients).toEqual([]);

      await samiApi.put(`/labs/${lab.id}/allow`).expect(204);
      await samiApi.put(`/labs/${lab.id}/allow`).expect(204); // twice is fine
      expect(
        (await samiApi.get('/labs/allowed').expect(200)).body.labs,
      ).toMatchObject([{ id: lab.id, name: 'Labo Test' }]);
      manage = await labApi.get(`/labs/${lab.id}/manage`).expect(200);
      expect(manage.body.patients).toEqual([
        {
          id: sami.id,
          firstName: 'Test',
          lastName: 'Sami',
          dateOfBirth: '1990-05-01T00:00:00.000Z',
          allowedAt: expect.any(String),
        },
      ]);

      // Not a PDF or a photo: refused.
      await send(labApi, lab.id, result, Buffer.from('not a file')).expect(400);
      const sent = await send(labApi, lab.id, {
        ...result,
        documentDate: '2026-12-01',
      }).expect(201);
      expect(sent.body).not.toHaveProperty('content');
      // Someone who didn't allow it gets nothing.
      await send(labApi, lab.id, { ...result, patientId: other.id }).expect(
        404,
      );

      const mine = (await samiApi.get('/documents').expect(200)).body.documents;
      expect(mine).toMatchObject([
        {
          id: sent.body.id,
          title: 'Glycémie',
          category: 'lab_result',
          mimeType: 'application/pdf',
          lab: { id: lab.id, name: 'Labo Test' },
        },
      ]);
      const notices = await tx.notification.findMany({
        where: { userId: sami.userId, type: 'lab_result' },
      });
      expect(notices).toHaveLength(1);
      expect(notices[0].content).toContain('Labo Test');
      expect(
        await tx.auditLog.count({
          where: { action: 'lab.result_sent', resourceId: sent.body.id },
        }),
      ).toBe(1);

      // A lab's result stays a lab result: a clear 400, not a 500.
      const refused = await samiApi
        .patch(`/documents/${sent.body.id}`)
        .send({ category: 'other' })
        .expect(400);
      expect(refused.body.message).toContain('laboratoire');
      await samiApi
        .patch(`/documents/${sent.body.id}`)
        .send({ title: 'Glycémie de décembre', category: 'lab_result' })
        .expect(200);

      // The lab can't open it: the file is the patient's.
      await labApi.get(`/documents/${sent.body.id}/file`).expect(403);
      manage = await labApi.get(`/labs/${lab.id}/manage`).expect(200);
      expect(manage.body.sent).toMatchObject([
        {
          id: sent.body.id,
          title: 'Glycémie de décembre',
          patient: { id: sami.id },
        },
      ]);

      // Withdrawn: no more results, and the lab no longer sees the patient.
      await samiApi.delete(`/labs/${lab.id}/allow`).expect(204);
      await samiApi.delete(`/labs/${lab.id}/allow`).expect(404);
      await send(labApi, lab.id, result).expect(404);
      manage = await labApi.get(`/labs/${lab.id}/manage`).expect(200);
      expect(manage.body.patients).toEqual([]);
      expect(
        await tx.auditLog.count({
          where: { actorId: sami.userId, action: { startsWith: 'lab.' } },
        }),
      ).toBe(2);
    }));

  it('keeps each lab to its own staff', () =>
    rolledBack(async (tx) => {
      const { newLab, newPatient, as } = await setup(tx);
      const first = await newLab('Labo Un');
      const second = await newLab('Labo Deux');
      const sami = await newPatient('Sami');
      await (
        await as(sami.userId, 'patient')
      )
        .put(`/labs/${first.lab.id}/allow`)
        .expect(204);
      const secondApi = await as(second.user.id, 'lab');
      await secondApi.get(`/labs/${first.lab.id}/manage`).expect(404);
      await secondApi
        .put(`/labs/${first.lab.id}/services`)
        .send({ services: [] })
        .expect(404);
      await send(secondApi, first.lab.id, {
        patientId: sami.id,
        title: 'x',
      }).expect(404);
      expect((await secondApi.get('/labs/mine').expect(200)).body.labs).toEqual(
        [expect.objectContaining({ id: second.lab.id })],
      );
    }));

  it('keeps the services, shown in dinars', () =>
    rolledBack(async (tx) => {
      const { city, newLab, as } = await setup(tx);
      const { lab, user } = await newLab('Labo Prix');
      const labApi = await as(user.id, 'lab');
      const { body } = await labApi
        .put(`/labs/${lab.id}/services`)
        .send({
          services: [
            { name: 'Numération sanguine', price: 12.5, delayDays: 1 },
            { name: 'Bilan lipidique', price: null, delayDays: null },
          ],
        })
        .expect(200);
      expect(body.services).toMatchObject([
        { name: 'Bilan lipidique', price: null, delayDays: null },
        { name: 'Numération sanguine', price: 12.5, delayDays: 1 },
      ]);
      const visitor = await startApi(tx);
      const found = await visitor
        .get('/labs')
        .query({ cityId: city.id, q: 'prix' })
        .expect(200);
      expect(found.body.total).toBe(1);
      expect(found.body.items[0].services).toHaveLength(2);
      await visitor.get(`/labs/${lab.id}`).expect(200);
      await visitor.get(`/labs/${anId}`).expect(404);
    }));

  it('lets the admin create a lab with its first account', () =>
    rolledBack(async (tx) => {
      const { city, as } = await setup(tx);
      const admin = await tx.user.create({
        data: {
          email: `${crypto.randomUUID()}@test.invalid`,
          passwordHash: 'x',
          firstName: 'Ad',
          lastName: 'Min',
          roles: { create: { role: 'admin' } },
        },
      });
      const api = await as(admin.id, 'admin');
      const email = `${crypto.randomUUID()}@test.invalid`;
      const body = {
        name: 'Labo Nouveau',
        cityId: city.id,
        address: '2 avenue Test',
        phone: '',
        user: {
          firstName: 'Lina',
          lastName: 'Labo',
          email,
          password: 'secret-123',
        },
      };
      const created = await api.post('/labs').send(body).expect(201);
      expect(created.body).toMatchObject({
        name: 'Labo Nouveau',
        phone: null,
        users: [{ email }],
      });
      const account = await tx.user.findUniqueOrThrow({
        where: { email },
        select: { roles: true, labs: true },
      });
      expect(account.roles.map((r) => r.role)).toEqual(['lab']);
      expect(account.labs[0].labId).toBe(created.body.id);
      await api.post('/labs').send(body).expect(409);
      await api
        .post('/labs')
        .send({
          ...body,
          cityId: 2_000_000_000,
          user: { ...body.user, email: `x${email}` },
        })
        .expect(400);
    }));
});
