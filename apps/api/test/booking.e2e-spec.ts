import { PrismaPg } from '@prisma/adapter-pg';
import type { AuthUser } from '../src/common/current-user.js';
import type {
  AppointmentStatus,
  Prisma,
} from '../src/generated/prisma/client.js';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { useRolledBack } from './rolled-back.js';
import { startApi } from './start-api.js';

const anyId = '01a27b13-0000-7000-8000-000000000000';
/** Monday 7 January 2030, 09:00 in Tunis. */
const nine = '2030-01-07T08:00:00.000Z';
const nineThirty = '2030-01-07T08:30:00.000Z';

describe('booking access', () => {
  it('needs a login', async () => {
    const api = await startApi({});
    await api
      .post('/appointments')
      .send({ doctorId: anyId, startsAt: nine })
      .expect(401);
  });

  it('is refused to a doctor', async () => {
    const api = await startApi({}, { id: anyId, roles: ['doctor'] });
    await api
      .post('/appointments')
      .send({ doctorId: anyId, startsAt: nine })
      .expect(403);
  });

  it.each([
    ['a doctor id that is not a UUID', { doctorId: '12', startsAt: nine }],
    [
      'a time without an offset',
      { doctorId: anyId, startsAt: '2030-01-07T08:00:00' },
    ],
    ['a time that is not a date', { doctorId: anyId, startsAt: 'tomorrow' }],
    ['an extra field', { doctorId: anyId, startsAt: nine, endsAt: nineThirty }],
  ])('rejects %s', async (_, body) => {
    const api = await startApi({}, { id: anyId, roles: ['patient'] });
    await api.post('/appointments').send(body).expect(400);
  });
});

describe.skipIf(!process.env.DATABASE_URL)('booking', () => {
  const rolledBack = useRolledBack();

  async function setup(tx: Prisma.TransactionClient) {
    const name = crypto.randomUUID();
    const city = await tx.city.create({ data: { name, governorate: name } });
    const specialty = await tx.specialty.create({ data: { name } });
    const newUser = () => ({
      create: {
        email: `${crypto.randomUUID()}@test.invalid`,
        passwordHash: 'x',
        firstName: 'Test',
        lastName: 'Test',
      },
    });
    /** A doctor who works on Mondays from 09:00 to 12:00, 30 minutes a slot. */
    const newDoctor = (
      verificationStatus: 'verified' | 'pending' = 'verified',
    ) =>
      tx.doctorProfile.create({
        data: {
          licenseNumber: crypto.randomUUID(),
          verificationStatus,
          user: newUser(),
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
    const newPatient = async () => {
      const profile = await tx.patientProfile.create({
        data: { user: newUser() },
      });
      const user: AuthUser = { id: profile.userId, roles: ['patient'] };
      return { profile, api: await startApi(tx, user) };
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
    return { newDoctor, newPatient, appointment };
  }

  it('creates a pending request and tells the doctor', () =>
    rolledBack(async (tx) => {
      const { newDoctor, newPatient } = await setup(tx);
      const doctor = await newDoctor();
      const { api } = await newPatient();

      const { body } = await api
        .post('/appointments')
        .send({ doctorId: doctor.id, startsAt: nine })
        .expect(201);

      expect(body).toMatchObject({
        status: 'pending',
        startsAt: nine,
        endsAt: nineThirty,
        doctor: { id: doctor.id },
        nextStatuses: ['cancelled'],
      });
      const notification = await tx.notification.findFirst({
        where: { appointmentId: body.id },
      });
      expect(notification).toMatchObject({
        userId: doctor.userId,
        type: 'appointment_requested',
      });
    }));

  it('lets two patients request the same slot', () =>
    rolledBack(async (tx) => {
      const { newDoctor, newPatient } = await setup(tx);
      const doctor = await newDoctor();
      for (const { api } of [await newPatient(), await newPatient()]) {
        await api
          .post('/appointments')
          .send({ doctorId: doctor.id, startsAt: nine })
          .expect(201);
      }
    }));

  it('refuses the same patient twice at the same time', () =>
    rolledBack(async (tx) => {
      const { newDoctor, newPatient } = await setup(tx);
      const doctor = await newDoctor();
      const { api } = await newPatient();
      const send = () =>
        api.post('/appointments').send({ doctorId: doctor.id, startsAt: nine });

      await send().expect(201);
      const { body } = await send().expect(409);
      expect(body.message).toBe('Vous avez déjà un rendez-vous à cette heure');
    }));

  it.each([
    ['pending', 409],
    ['confirmed', 409],
    ['cancelled', 201],
  ] as const)(
    'with a %s appointment at that time with another doctor, answers %i',
    (status, code) =>
      rolledBack(async (tx) => {
        const { newDoctor, newPatient, appointment } = await setup(tx);
        const [doctor, other] = [await newDoctor(), await newDoctor()];
        const { profile, api } = await newPatient();
        await appointment(other.id, profile.id, status);

        await api
          .post('/appointments')
          .send({ doctorId: doctor.id, startsAt: nine })
          .expect(code);
      }),
  );

  it('refuses a slot another patient already has confirmed', () =>
    rolledBack(async (tx) => {
      const { newDoctor, newPatient, appointment } = await setup(tx);
      const doctor = await newDoctor();
      const first = await newPatient();
      await appointment(doctor.id, first.profile.id, 'confirmed');
      const { api } = await newPatient();

      const { body } = await api
        .post('/appointments')
        .send({ doctorId: doctor.id, startsAt: nine })
        .expect(409);
      expect(body.message).toBe('Ce créneau n’est plus disponible');
    }));

  it.each([
    ['not on the slot grid', '2030-01-07T08:10:00.000Z'],
    ['outside the schedule', '2030-01-07T12:00:00.000Z'],
    ['in the past', '2020-01-06T08:00:00.000Z'],
  ])('refuses a time %s', (_, startsAt) =>
    rolledBack(async (tx) => {
      const { newDoctor, newPatient } = await setup(tx);
      const doctor = await newDoctor();
      const { api } = await newPatient();
      await api
        .post('/appointments')
        .send({ doctorId: doctor.id, startsAt })
        .expect(409);
    }),
  );

  it('answers 404 for an unknown or unverified doctor', () =>
    rolledBack(async (tx) => {
      const { newDoctor, newPatient } = await setup(tx);
      const pending = await newDoctor('pending');
      const { api } = await newPatient();
      for (const doctorId of [anyId, pending.id]) {
        const { body } = await api
          .post('/appointments')
          .send({ doctorId, startsAt: nine })
          .expect(404);
        expect(body.message).toBe('Médecin introuvable');
      }
    }));

  it('refuses an appointment that only partly overlaps another one', () =>
    rolledBack(async (tx) => {
      const { newDoctor, newPatient, appointment } = await setup(tx);
      const [doctor, other] = [await newDoctor(), await newDoctor()];
      const { profile, api } = await newPatient();
      // 09:15 to 09:45 with another doctor; the request is 09:00 to 09:30.
      await appointment(
        other.id,
        profile.id,
        'pending',
        '2030-01-07T08:15:00.000Z',
      );

      const { body } = await api
        .post('/appointments')
        .send({ doctorId: doctor.id, startsAt: nine })
        .expect(409);
      expect(body.message).toBe('Vous avez déjà un rendez-vous à cette heure');
    }));

  it('refuses a user with the patient role but no patient profile', () =>
    rolledBack(async (tx) => {
      const { newDoctor } = await setup(tx);
      const doctor = await newDoctor();
      const user = await tx.user.create({
        data: {
          email: `${crypto.randomUUID()}@test.invalid`,
          passwordHash: 'x',
          firstName: 'Test',
          lastName: 'Test',
        },
      });
      const api = await startApi(tx, { id: user.id, roles: ['patient'] });

      await api
        .post('/appointments')
        .send({ doctorId: doctor.id, startsAt: nine })
        .expect(403);
    }));

  it('refuses a doctor booking with their own profile', () =>
    rolledBack(async (tx) => {
      const { newDoctor } = await setup(tx);
      const doctor = await newDoctor();
      // The same person is also a patient.
      await tx.patientProfile.create({ data: { userId: doctor.userId } });
      const api = await startApi(tx, {
        id: doctor.userId,
        roles: ['patient', 'doctor'],
      });

      const { body } = await api
        .post('/appointments')
        .send({ doctorId: doctor.id, startsAt: nine })
        .expect(403);
      expect(body.message).toBe(
        'Vous ne pouvez pas prendre rendez-vous avec vous-même',
      );
    }));
});

describe.skipIf(!process.env.DATABASE_URL)('booking at the same moment', () => {
  let prisma: PrismaClient;

  beforeAll(() => {
    prisma = new PrismaClient({
      adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
    });
  });
  afterAll(() => prisma.$disconnect());

  it('books only once when one patient sends two requests together', async () => {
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
      const api = await startApi(prisma, {
        id: patient.userId,
        roles: ['patient'],
      });
      const send = () =>
        api.post('/appointments').send({ doctorId: doctor.id, startsAt: nine });
      // The same patient asks for 09:00 twice at the same moment.
      const codes = (await Promise.all([send(), send()])).map((r) => r.status);

      expect(codes.sort((a, b) => a - b)).toEqual([201, 409]);
      expect(
        await prisma.appointment.count({ where: { patientId: patient.id } }),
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
