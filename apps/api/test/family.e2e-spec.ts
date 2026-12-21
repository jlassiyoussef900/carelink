import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import type { AuthUser } from '../src/common/current-user.js';
import type { Prisma, Role } from '../src/generated/prisma/client.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { configureApp } from '../src/setup.js';
import { useRolledBack } from './rolled-back.js';
import { startApi } from './start-api.js';

const anyId = '01a27b13-0000-7000-8000-000000000000';
const mine = '/patients/me/appointments';
const asthma = { kind: 'condition', title: 'Asthme', occurredOn: '2020-03-01' };
const all = { canAppointments: true, canTreatments: true, canRecord: true };
const none = { canAppointments: false, canTreatments: false, canRecord: false };

describe.skipIf(!process.env.DATABASE_URL)('family', () => {
  const rolledBack = useRolledBack();

  async function setup(tx: Prisma.TransactionClient) {
    const newPatient = (login = true) =>
      tx.patientProfile.create({
        data: {
          user: {
            create: {
              ...(login && {
                email: `${crypto.randomUUID()}@test.invalid`,
                passwordHash: 'x',
              }),
              firstName: 'Test',
              lastName: login ? 'Adulte' : 'Enfant',
              roles: { create: { role: 'patient' } },
            },
          },
        },
        include: { user: true },
      });
    const as = (id: string, ...roles: Role[]) => {
      const user: AuthUser = { id, roles };
      return startApi(tx, user);
    };
    const helper = await newPatient();
    const patient = await newPatient();
    const link = (data: Partial<Prisma.FamilyLinkUncheckedCreateInput> = {}) =>
      tx.familyLink.create({
        data: {
          patientId: patient.id,
          memberId: helper.userId,
          kind: 'caregiver',
          relationship: 'child',
          status: 'active',
          ...all,
          ...data,
        },
      });
    return { helper, patient, newPatient, as, link };
  }

  it.each([
    ['canAppointments', mine],
    ['canAppointments', '/patients/me/waiting-room'],
    ['canTreatments', '/treatments'],
    ['canRecord', '/patients/me/record'],
  ] as const)('opens %s only with its switch: %s', (column, path) =>
    rolledBack(async (tx) => {
      const { helper, patient, as, link } = await setup(tx);
      const api = await as(helper.userId, 'patient');
      const get = () => api.get(path).set('X-Patient-Id', patient.id);
      await get().expect(404); // no link
      const { id } = await link({ ...none, [column]: true });
      await get().expect(200);
      await tx.familyLink.update({
        where: { id },
        data: { ...all, [column]: false },
      });
      await get().expect(404);
    }),
  );

  it.each([
    ['pending', { status: 'pending' as const }],
    ['ended', { status: 'ended' as const, endedAt: new Date() }],
  ])('gives nothing with a link that is %s', (_, data) =>
    rolledBack(async (tx) => {
      const { helper, patient, as, link } = await setup(tx);
      await link(data);
      const api = await as(helper.userId, 'patient');
      await api.get(mine).set('X-Patient-Id', patient.id).expect(404);
    }),
  );

  // The other tests set the user themselves. Here the session guard finds it,
  // so this fails if the family guard runs first.
  it('works with a real login, and needs one', () =>
    rolledBack(async (tx) => {
      const { helper, patient, link } = await setup(tx);
      await link();
      const module = await Test.createTestingModule({ imports: [AppModule] })
        .overrideProvider(PrismaService)
        .useValue(tx)
        .compile();
      const app = module.createNestApplication();
      configureApp(app);
      await app.init();
      const token = await app.get(JwtService).signAsync({ sub: helper.userId });
      const get = () =>
        request(app.getHttpServer())
          .get(`/api${mine}`)
          .set('X-Patient-Id', patient.id);
      await get().expect(401);
      await get().set('Authorization', `Bearer ${token}`).expect(200);
    }));

  it('stores an email and a password together, or neither', () =>
    rolledBack(async (tx) => {
      const half = tx.user.create({
        data: { email: 'half@test.invalid', firstName: 'A', lastName: 'B' },
      });
      await expect(half).rejects.toThrow();
    }));

  it('refuses a suspended patient, a bad id and an unsupported route', () =>
    rolledBack(async (tx) => {
      const { helper, patient, as, link } = await setup(tx);
      await link();
      const api = await as(helper.userId, 'patient');
      await api.get(mine).set('X-Patient-Id', 'x').expect(404);
      await api
        .get('/notifications')
        .set('X-Patient-Id', patient.id)
        .expect(400);
      await tx.user.update({
        where: { id: patient.userId },
        data: { status: 'suspended' },
      });
      await api.get(mine).set('X-Patient-Id', patient.id).expect(404);
    }));

  it('keeps guardian actions from a caregiver', () =>
    rolledBack(async (tx) => {
      const { helper, patient, as, link } = await setup(tx);
      await link();
      const api = await as(helper.userId, 'patient');
      await api
        .post('/patients/me/record')
        .set('X-Patient-Id', patient.id)
        .send(asthma)
        .expect(403);
      await api
        .post(`/treatments/${anyId}/stop`)
        .set('X-Patient-Id', patient.id)
        .expect(403);
    }));

  it('logs who opened the record, and has the guardian as author', () =>
    rolledBack(async (tx) => {
      const { helper, newPatient, as, link } = await setup(tx);
      const child = await newPatient(false);
      await link({
        patientId: child.id,
        kind: 'guardian',
        relationship: 'parent',
      });
      const api = await as(helper.userId, 'patient');
      const added = await api
        .post('/patients/me/record')
        .set('X-Patient-Id', child.id)
        .send(asthma)
        .expect(201);
      expect(added.body).toMatchObject({ source: 'patient', canChange: true });
      await api
        .get('/patients/me/record')
        .set('X-Patient-Id', child.id)
        .expect(200);
      const reads = await tx.auditLog.findMany({
        where: {
          action: 'medical_record.read',
          resourceId: child.id,
          purpose: 'personal',
        },
        select: { actorId: true },
      });
      expect(reads).toEqual([{ actorId: helper.userId }]);
    }));

  it('gives a helper who is a doctor only patient rights', () =>
    rolledBack(async (tx) => {
      const { helper, patient, as, link } = await setup(tx);
      await link();
      const name = crypto.randomUUID();
      const doctor = await tx.doctorProfile.create({
        data: {
          licenseNumber: name,
          verificationStatus: 'verified',
          user: { connect: { id: helper.userId } },
          city: { create: { name, governorate: name } },
          specialty: { create: { name } },
        },
      });
      const appointment = await tx.appointment.create({
        data: {
          doctorId: doctor.id,
          patientId: patient.id,
          startsAt: new Date('2030-01-07T08:00:00Z'),
          endsAt: new Date('2030-01-07T08:30:00Z'),
        },
      });
      const api = await as(helper.userId, 'patient', 'doctor');
      const change = (status: string) =>
        api
          .patch(`/appointments/${appointment.id}/status`)
          .set('X-Patient-Id', patient.id)
          .send({ status });
      await change('confirmed').expect(403);
      await change('cancelled').expect(200);
    }));

  const child = {
    firstName: 'Lina',
    lastName: 'Test',
    dateOfBirth: '2018-05-04',
    relationship: 'parent',
    guardianConfirmed: true,
  };
  const can = { appointments: true, treatments: false, record: false };

  it('lets a parent add a child, act for them and delete an unused profile', () =>
    rolledBack(async (tx) => {
      const { helper, patient, as } = await setup(tx);
      const api = await as(helper.userId, 'patient');
      const { body } = await api
        .post('/family/children')
        .send(child)
        .expect(201);
      await api.get(mine).set('X-Patient-Id', body.patientId).expect(200);
      const family = await api.get('/family').expect(200);
      expect(family.body.people).toMatchObject([
        { patientId: body.patientId, kind: 'guardian', firstName: 'Lina' },
      ]);
      const stranger = await as(patient.userId, 'patient');
      await stranger.delete(`/family/children/${body.patientId}`).expect(404);
      await api.delete(`/family/links/${body.id}`).expect(404); // guardian
      await api.delete(`/family/children/${body.patientId}`).expect(204);
      const left = await tx.patientProfile.count({
        where: { id: body.patientId },
      });
      expect(left).toBe(0);
    }));

  it('keeps a child profile that has health data', () =>
    rolledBack(async (tx) => {
      const { helper, as } = await setup(tx);
      const api = await as(helper.userId, 'patient');
      const { body } = await api
        .post('/family/children')
        .send(child)
        .expect(201);
      await api
        .post('/patients/me/record')
        .set('X-Patient-Id', body.patientId)
        .send(asthma)
        .expect(201);
      await api.delete(`/family/children/${body.patientId}`).expect(409);
    }));

  it('gives access from the acceptance until the end', () =>
    rolledBack(async (tx) => {
      const { helper, patient, as } = await setup(tx);
      const me = await as(patient.userId, 'patient');
      const other = await as(helper.userId, 'patient');
      const invite = { email: helper.user.email, relationship: 'child', can };
      const { body } = await me
        .post('/family/caregivers')
        .send(invite)
        .expect(201);
      const link = `/family/links/${body.id}`;
      await me.post('/family/caregivers').send(invite).expect(409);
      const read = () => other.get(mine).set('X-Patient-Id', patient.id);
      await read().expect(404);
      await me.post(`${link}/accept`).expect(404); // only the person invited
      await other.post(`${link}/accept`).expect(204);
      await read().expect(200);
      // The helper can't widen their own access.
      await other
        .patch(link)
        .send({ can: { ...can, record: true } })
        .expect(404);
      await me
        .patch(link)
        .send({ can: { ...can, appointments: false, treatments: true } })
        .expect(204);
      await read().expect(404);
      await other.delete(link).expect(204);
      await me.delete(link).expect(404); // already ended
      const rows = await tx.auditLog.findMany({
        where: { resourceId: body.id },
        select: { action: true, actorId: true },
        orderBy: { id: 'asc' },
      });
      expect(rows).toEqual([
        { action: 'family_link.invited', actorId: patient.userId },
        { action: 'family_link.accepted', actorId: helper.userId },
        { action: 'family_link.changed', actorId: patient.userId },
        { action: 'family_link.ended', actorId: helper.userId },
      ]);
    }));

  it('gives the same answer for an unknown email and a non-patient', () =>
    rolledBack(async (tx) => {
      const { helper, patient, as } = await setup(tx);
      await tx.userRole.deleteMany({ where: { userId: helper.userId } });
      const api = await as(patient.userId, 'patient');
      const invite = (email: string | null) =>
        api
          .post('/family/caregivers')
          .send({ email, relationship: 'other', can });
      const unknown = await invite('nobody@test.invalid').expect(404);
      const notPatient = await invite(helper.user.email).expect(404);
      expect(notPatient.body).toEqual(unknown.body);
      await invite(patient.user.email).expect(403); // yourself
    }));

  it('shows a child’s notices to the guardian, but not an adult’s', () =>
    rolledBack(async (tx) => {
      const { helper, patient, newPatient, as, link } = await setup(tx);
      const kid = await newPatient(false);
      await link({
        patientId: kid.id,
        kind: 'guardian',
        relationship: 'parent',
      });
      await link(); // caregiver of an adult
      const notice = (userId: string) =>
        tx.notification.create({
          data: { userId, type: 'appointment_confirmed', content: 'x' },
        });
      const forKid = await notice(kid.userId);
      await notice(patient.userId);
      const api = await as(helper.userId, 'patient');
      const before = await api.get('/notifications').expect(200);
      expect(before.body.unread).toBe(1);
      expect(before.body.notifications).toMatchObject([
        { id: forKid.id, person: { patientId: kid.id, lastName: 'Enfant' } },
      ]);
      await api
        .post('/notifications/read')
        .send({ ids: [forKid.id] })
        .expect(204);
      const after = await api.get('/notifications').expect(200);
      expect(after.body.unread).toBe(0);
    }));
});
