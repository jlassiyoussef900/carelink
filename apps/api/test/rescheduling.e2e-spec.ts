import { PrismaPg } from '@prisma/adapter-pg';
import type { AuthUser } from '../src/common/current-user.js';
import type {
  AppointmentStatus,
  Prisma,
  Role,
} from '../src/generated/prisma/client.js';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { useRolledBack } from './rolled-back.js';
import { startApi } from './start-api.js';

const anyId = '01a27b13-0000-7000-8000-000000000000';
/** Monday 7 January 2030 in Tunis (UTC+1). The doctor works 09:00 to 12:00. */
const nine = '2030-01-07T08:00:00.000Z';
const nineThirty = '2030-01-07T08:30:00.000Z';
const ten = '2030-01-07T09:00:00.000Z';
const one = '2030-01-07T12:00:00.000Z';
const path = (id: string) => `/appointments/${id}/reschedule`;

describe('rescheduling access', () => {
  it('needs a login', async () => {
    await (
      await startApi({})
    )
      .post(path(anyId))
      .send({ startsAt: ten })
      .expect(401);
  });

  it.each([
    ['a bad id', '12', { startsAt: ten }],
    ['a time without an offset', anyId, { startsAt: '2030-01-07T09:00:00' }],
    ['another doctor', anyId, { startsAt: ten, doctorId: anyId }],
  ])('rejects %s', async (_, id, body) => {
    const api = await startApi({}, { id: anyId, roles: ['patient'] });
    await api.post(path(id)).send(body).expect(400);
  });
});

describe.skipIf(!process.env.DATABASE_URL)('rescheduling', () => {
  const rolledBack = useRolledBack();

  async function setup(tx: Prisma.TransactionClient) {
    const name = crypto.randomUUID();
    const city = await tx.city.create({ data: { name, governorate: name } });
    const specialty = await tx.specialty.create({ data: { name } });
    const newUser = (role: Role) => ({
      create: {
        email: `${crypto.randomUUID()}@test.invalid`,
        passwordHash: 'x',
        firstName: 'Test',
        lastName: 'Test',
        roles: { create: { role } },
      },
    });
    const newDoctor = () =>
      tx.doctorProfile.create({
        data: {
          licenseNumber: crypto.randomUUID(),
          verificationStatus: 'verified',
          user: newUser('doctor'),
          city: { connect: { id: city.id } },
          specialty: { connect: { id: specialty.id } },
          availabilities: {
            create: {
              weekday: 1,
              startMinute: 540,
              endMinute: 720,
              slotMinutes: 30,
            },
          },
        },
      });
    const newPatient = () =>
      tx.patientProfile.create({ data: { user: newUser('patient') } });
    const as = (id: string, role: Role) => {
      const user: AuthUser = { id, roles: [role] };
      return startApi(tx, user);
    };
    const appointment = (
      doctorId: string,
      patientId: string,
      status: AppointmentStatus,
      startsAt = nine,
    ) =>
      tx.appointment.create({
        data: {
          doctorId,
          patientId,
          status,
          startsAt: new Date(startsAt),
          endsAt: new Date(new Date(startsAt).getTime() + 30 * 60_000),
        },
      });
    const doctor = await newDoctor();
    const patient = await newPatient();
    const notes = (userId: string) =>
      tx.notification.findMany({
        where: { userId },
        orderBy: { createdAt: 'asc' },
        select: { type: true, content: true },
      });
    const statusOf = async (id: string) =>
      (await tx.appointment.findUniqueOrThrow({ where: { id } })).status;
    return {
      tx,
      doctor,
      patient,
      newDoctor,
      newPatient,
      as,
      appointment,
      notes,
      statusOf,
      asPatient: () => as(patient.userId, 'patient'),
      asDoctor: () => as(doctor.userId, 'doctor'),
    };
  }

  it("replaces the patient's request at once", () =>
    rolledBack(async (tx) => {
      const { doctor, patient, appointment, asPatient, notes, statusOf } =
        await setup(tx);
      const old = await appointment(doctor.id, patient.id, 'pending');

      const res = await (
        await asPatient()
      )
        .post(path(old.id))
        .send({ startsAt: ten })
        .expect(201);

      expect(res.body).toMatchObject({
        status: 'pending',
        startsAt: ten,
        movedFrom: { id: old.id, startsAt: nine },
        pendingMove: null,
        canReschedule: true,
      });
      expect(await statusOf(old.id)).toBe('rescheduled');
      expect(await notes(doctor.userId)).toEqual([
        {
          type: 'appointment_rescheduled',
          content: 'Demande de déplacement d’un rendez-vous.',
        },
      ]);
    }));

  it('keeps a confirmed time until the move is accepted', () =>
    rolledBack(async (tx) => {
      const s = await setup(tx);
      const old = await s.appointment(s.doctor.id, s.patient.id, 'confirmed');
      const patient = await s.asPatient();

      const res = await patient
        .post(path(old.id))
        .send({ startsAt: ten })
        .expect(201);
      const moveId = res.body.id as string;
      expect(res.body).toMatchObject({
        status: 'pending',
        movedFrom: { id: old.id },
        canReschedule: false,
      });
      expect(await s.statusOf(old.id)).toBe('confirmed');

      const before = await patient.get(`/appointments/${old.id}`).expect(200);
      expect(before.body).toMatchObject({
        status: 'confirmed',
        pendingMove: { id: moveId, startsAt: ten },
        canReschedule: false,
      });
      // One waiting move at a time.
      await patient.post(path(old.id)).send({ startsAt: one }).expect(409);
      await patient.post(path(moveId)).send({ startsAt: one }).expect(409);

      // Accepting it gives up the old time in the same step.
      const doctor = await s.asDoctor();
      await doctor
        .patch(`/appointments/${moveId}/status`)
        .send({ status: 'confirmed' })
        .expect(200);
      expect(await s.statusOf(old.id)).toBe('rescheduled');
      const after = await patient.get(`/appointments/${old.id}`).expect(200);
      expect(after.body).toMatchObject({
        status: 'rescheduled',
        movedTo: { id: moveId, startsAt: ten },
        canReschedule: false,
      });
      expect((await s.notes(s.patient.userId)).at(-1)).toEqual({
        type: 'appointment_confirmed',
        content: 'Le déplacement de votre rendez-vous est accepté.',
      });

      // 09:00 is free again for someone else.
      const other = await s.newPatient();
      await (
        await s.as(other.userId, 'patient')
      )
        .post('/appointments')
        .send({ doctorId: s.doctor.id, startsAt: nine })
        .expect(201);
    }));

  it('keeps the old time when the move is refused, and allows a new move', () =>
    rolledBack(async (tx) => {
      const s = await setup(tx);
      const old = await s.appointment(s.doctor.id, s.patient.id, 'confirmed');
      const patient = await s.asPatient();
      const move = await patient
        .post(path(old.id))
        .send({ startsAt: ten })
        .expect(201);

      await (
        await s.asDoctor()
      )
        .patch(`/appointments/${move.body.id}/status`)
        .send({ status: 'cancelled' })
        .expect(200);

      expect(await s.statusOf(old.id)).toBe('confirmed');
      const refused = await tx.appointment.findUniqueOrThrow({
        where: { id: move.body.id as string },
      });
      expect(refused).toMatchObject({
        status: 'cancelled',
        rescheduledFromId: null,
      });
      expect((await s.notes(s.patient.userId)).at(-1)).toEqual({
        type: 'appointment_cancelled',
        content:
          'Le déplacement n’a pas été accepté : votre rendez-vous reste à l’heure prévue.',
      });
      await patient.post(path(old.id)).send({ startsAt: one }).expect(409);
      await patient
        .post(path(old.id))
        .send({ startsAt: nineThirty })
        .expect(201);
    }));

  it('tells the clinic when the patient withdraws a move', () =>
    rolledBack(async (tx) => {
      const s = await setup(tx);
      const old = await s.appointment(s.doctor.id, s.patient.id, 'confirmed');
      const patient = await s.asPatient();
      const move = await patient
        .post(path(old.id))
        .send({ startsAt: ten })
        .expect(201);

      await patient
        .patch(`/appointments/${move.body.id}/status`)
        .send({ status: 'cancelled' })
        .expect(200);

      expect(await s.statusOf(old.id)).toBe('confirmed');
      expect((await s.notes(s.doctor.userId)).at(-1)).toEqual({
        type: 'appointment_cancelled',
        content: 'Le patient a retiré sa demande de déplacement.',
      });
    }));

  it('closes the waiting move when the old appointment is cancelled', () =>
    rolledBack(async (tx) => {
      const s = await setup(tx);
      const old = await s.appointment(s.doctor.id, s.patient.id, 'confirmed');
      const patient = await s.asPatient();
      const move = await patient
        .post(path(old.id))
        .send({ startsAt: ten })
        .expect(201);

      await patient
        .patch(`/appointments/${old.id}/status`)
        .send({ status: 'cancelled' })
        .expect(200);

      expect(await s.statusOf(move.body.id as string)).toBe('cancelled');
    }));

  it('closes the move when the new time is given to someone else', () =>
    rolledBack(async (tx) => {
      const s = await setup(tx);
      const old = await s.appointment(s.doctor.id, s.patient.id, 'confirmed');
      const patient = await s.asPatient();
      const move = await patient
        .post(path(old.id))
        .send({ startsAt: ten })
        .expect(201);
      const other = await s.newPatient();
      const theirs = await s.appointment(s.doctor.id, other.id, 'pending', ten);

      await (
        await s.asDoctor()
      )
        .patch(`/appointments/${theirs.id}/status`)
        .send({ status: 'confirmed' })
        .expect(200);

      expect(await s.statusOf(move.body.id as string)).toBe('cancelled');
      expect(await s.statusOf(old.id)).toBe('confirmed');
      // The old appointment can be moved again.
      await patient
        .post(path(old.id))
        .send({ startsAt: nineThirty })
        .expect(201);
    }));

  it("refuses to accept a move when the old appointment isn't confirmed anymore", () =>
    rolledBack(async (tx) => {
      const s = await setup(tx);
      const old = await s.appointment(s.doctor.id, s.patient.id, 'confirmed');
      const move = await (
        await s.asPatient()
      )
        .post(path(old.id))
        .send({ startsAt: ten })
        .expect(201);
      // Changed behind the API's back, as by a second, simultaneous request.
      await tx.appointment.update({
        where: { id: old.id },
        data: { status: 'no_show' },
      });

      await (
        await s.asDoctor()
      )
        .patch(`/appointments/${move.body.id}/status`)
        .send({ status: 'confirmed' })
        .expect(409);
      expect(await s.statusOf(move.body.id as string)).toBe('pending');
    }));

  it('lets the clinic move a confirmed appointment at once', () =>
    rolledBack(async (tx) => {
      const s = await setup(tx);
      const old = await s.appointment(s.doctor.id, s.patient.id, 'confirmed');
      const other = await s.newPatient();
      const request = await s.appointment(
        s.doctor.id,
        other.id,
        'pending',
        ten,
      );
      const secretary = await tx.user.create({
        data: {
          email: `${crypto.randomUUID()}@test.invalid`,
          passwordHash: 'x',
          firstName: 'Test',
          lastName: 'Test',
          roles: { create: { role: 'secretary' } },
          worksFor: { create: { doctorId: s.doctor.id } },
        },
      });

      const res = await (
        await s.as(secretary.id, 'secretary')
      )
        .post(path(old.id))
        .send({ startsAt: ten })
        .expect(201);

      expect(res.body).toMatchObject({ status: 'confirmed', startsAt: ten });
      expect(await s.statusOf(old.id)).toBe('rescheduled');
      // The time went to this patient, so the other request is closed.
      expect(await s.statusOf(request.id)).toBe('cancelled');
      expect((await s.notes(s.patient.userId)).at(-1)).toEqual({
        type: 'appointment_rescheduled',
        content: 'Votre rendez-vous a été déplacé.',
      });
      expect((await s.notes(other.userId)).at(-1)?.content).toMatch(
        /attribué à un autre patient/,
      );
    }));

  it("doesn't let the clinic move a request", () =>
    rolledBack(async (tx) => {
      const s = await setup(tx);
      const request = await s.appointment(s.doctor.id, s.patient.id, 'pending');
      await (
        await s.asDoctor()
      )
        .post(path(request.id))
        .send({ startsAt: ten })
        .expect(403);
    }));

  it('only moves to a free time, when the patient is free', () =>
    rolledBack(async (tx) => {
      const s = await setup(tx);
      const old = await s.appointment(s.doctor.id, s.patient.id, 'confirmed');
      const patient = await s.asPatient();
      const other = await s.newPatient();
      await s.appointment(s.doctor.id, other.id, 'confirmed', ten);
      const otherDoctor = await s.newDoctor();
      await s.appointment(otherDoctor.id, s.patient.id, 'pending', nineThirty);

      // Taken by someone else, outside the schedule, the same time, busy.
      await patient.post(path(old.id)).send({ startsAt: ten }).expect(409);
      await patient.post(path(old.id)).send({ startsAt: one }).expect(409);
      await patient.post(path(old.id)).send({ startsAt: nine }).expect(409);
      await patient
        .post(path(old.id))
        .send({ startsAt: nineThirty })
        .expect(409);
      expect(await s.statusOf(old.id)).toBe('confirmed');
    }));

  it("doesn't move an appointment that has started", () =>
    rolledBack(async (tx) => {
      const s = await setup(tx);
      const past = await s.appointment(
        s.doctor.id,
        s.patient.id,
        'confirmed',
        '2020-01-06T08:00:00.000Z',
      );
      await (
        await s.asPatient()
      )
        .post(path(past.id))
        .send({ startsAt: ten })
        .expect(409);
    }));

  it('hides the appointment from everyone else', () =>
    rolledBack(async (tx) => {
      const s = await setup(tx);
      const old = await s.appointment(s.doctor.id, s.patient.id, 'confirmed');
      const otherPatient = await s.newPatient();
      const otherDoctor = await s.newDoctor();
      const stranger = await tx.user.create({
        data: {
          email: `${crypto.randomUUID()}@test.invalid`,
          passwordHash: 'x',
          firstName: 'Test',
          lastName: 'Test',
          roles: { create: { role: 'secretary' } },
        },
      });
      for (const api of [
        await s.as(otherPatient.userId, 'patient'),
        await s.as(otherDoctor.userId, 'doctor'),
        await s.as(stranger.id, 'secretary'),
      ]) {
        await api.post(path(old.id)).send({ startsAt: ten }).expect(404);
      }
      expect(await s.statusOf(old.id)).toBe('confirmed');
    }));
});

describe.skipIf(!process.env.DATABASE_URL)('moving at the same moment', () => {
  let prisma: PrismaClient;

  beforeAll(() => {
    prisma = new PrismaClient({
      adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
    });
  });
  afterAll(() => prisma.$disconnect());

  it('accepts only one of two moves of the same appointment', async () => {
    // Everything this test creates carries this tag, so it can all be found and
    // deleted, even when the test stops halfway.
    const tag = crypto.randomUUID();
    const newUser = (who: string) => ({
      create: {
        email: `${tag}-${who}@test.invalid`,
        passwordHash: 'x',
        firstName: 'Test',
        lastName: 'Test',
      },
    });

    try {
      const doctor = await prisma.doctorProfile.create({
        data: {
          licenseNumber: tag,
          verificationStatus: 'verified',
          user: newUser('doctor'),
          city: { create: { name: tag, governorate: tag } },
          specialty: { create: { name: tag } },
          availabilities: {
            create: {
              weekday: 1,
              startMinute: 540,
              endMinute: 720,
              slotMinutes: 30,
            },
          },
        },
      });
      const patient = await prisma.patientProfile.create({
        data: { user: newUser('patient') },
      });
      const old = await prisma.appointment.create({
        data: {
          doctorId: doctor.id,
          patientId: patient.id,
          status: 'confirmed',
          startsAt: new Date(nine),
          endsAt: new Date(nineThirty),
        },
      });
      const api = await startApi(prisma, {
        id: patient.userId,
        roles: ['patient'],
      });
      const send = (startsAt: string) =>
        api.post(path(old.id)).send({ startsAt });
      // Two tabs move the same appointment to two times at once.
      const codes = (await Promise.all([send(ten), send(nineThirty)])).map(
        (r) => r.status,
      );

      expect(codes.sort((a, b) => a - b)).toEqual([201, 409]);
      expect(
        await prisma.appointment.count({
          where: { rescheduledFromId: old.id, status: 'pending' },
        }),
      ).toBe(1);
    } finally {
      // Appointments first (they block deleting the profiles); notifications go with them.
      await prisma.appointment.deleteMany({
        where: { doctor: { licenseNumber: tag } },
      });
      // Deleting the users deletes their profiles and the doctor's availability.
      await prisma.user.deleteMany({ where: { email: { startsWith: tag } } });
      await prisma.city.deleteMany({ where: { name: tag } });
      await prisma.specialty.deleteMany({ where: { name: tag } });
    }
  });
});
