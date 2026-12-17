import { EventEmitter2 } from '@nestjs/event-emitter';
import { PrismaPg } from '@prisma/adapter-pg';
import { AppointmentsService } from '../src/appointments/appointments.service.js';
import { AvailabilityService } from '../src/availability/availability.service.js';
import type { AuthUser } from '../src/common/current-user.js';
import { PrismaClient } from '../src/generated/prisma/client.js';
import type { PrismaService } from '../src/prisma/prisma.service.js';
import { startApi } from './start-api.js';

/** Monday 7 January 2030, 09:00 in Tunis. */
const startsAt = new Date('2030-01-07T08:00:00Z');
const endsAt = new Date('2030-01-07T08:30:00Z');

/**
 * These need two real transactions at once, so they can't be rolled back like
 * the other tests. They delete everything they create.
 */
describe.skipIf(!process.env.DATABASE_URL)('at the same moment', () => {
  let prisma: PrismaClient;

  beforeAll(() => {
    prisma = new PrismaClient({
      adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
    });
  });
  afterAll(() => prisma.$disconnect());

  type Clinic = Awaited<ReturnType<typeof createClinic>>;

  /** A doctor who works on Mondays from 09:00, and two patients. */
  async function createClinic(tag: string) {
    const newUser = (who: string) => ({
      create: {
        email: `${tag}-${who}@test.invalid`,
        passwordHash: 'x',
        firstName: 'Test',
        lastName: 'Test',
      },
    });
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
    const newPatient = (who: string) =>
      prisma.patientProfile.create({ data: { user: newUser(who) } });
    const patients = [await newPatient('first'), await newPatient('second')];
    const request = (patientId: string) =>
      prisma.appointment.create({
        data: { doctorId: doctor.id, patientId, startsAt, endsAt },
      });
    const doctorUser: AuthUser = { id: doctor.userId, roles: ['doctor'] };
    const statuses = async () => {
      const rows = await prisma.appointment.findMany({
        where: { doctorId: doctor.id },
      });
      return rows.map((row) => row.status).sort();
    };
    return { doctor, patients, request, doctorUser, statuses };
  }

  async function withClinic(test: (clinic: Clinic) => Promise<void>) {
    // Everything created carries this tag, so it can all be found and deleted,
    // even when the test stops halfway.
    const tag = crypto.randomUUID();
    try {
      await test(await createClinic(tag));
    } finally {
      // Appointments first: they block deleting the profiles.
      await prisma.appointment.deleteMany({
        where: { doctor: { licenseNumber: tag } },
      });
      await prisma.user.deleteMany({ where: { email: { startsWith: tag } } });
      await prisma.city.deleteMany({ where: { name: tag } });
      await prisma.specialty.deleteMany({ where: { name: tag } });
    }
  }

  it('confirms only one of two requests for the same time', () =>
    withClinic(async ({ patients, request, doctorUser, statuses }) => {
      const requests = [
        await request(patients[0].id),
        await request(patients[1].id),
      ];
      const api = await startApi(prisma, doctorUser);
      const answers = await Promise.all(
        requests.map(({ id }) =>
          api
            .patch(`/appointments/${id}/status`)
            .send({ status: 'confirmed' })
            .then((answer) => answer.status),
        ),
      );
      expect(answers.sort((a, b) => a - b)).toEqual([200, 409]);
      expect(await statuses()).toEqual(['cancelled', 'confirmed']);
    }));

  it('refuses a booking when the time is confirmed just after the slot check', () =>
    withClinic(async ({ doctor, patients, request, doctorUser, statuses }) => {
      const first = await request(patients[0].id);
      const db = prisma as unknown as PrismaService;
      const events = new EventEmitter2();
      const real = new AvailabilityService(db);
      const confirmBetween = {
        getFreeSlots: async (
          ...args: Parameters<AvailabilityService['getFreeSlots']>
        ) => {
          const slots = await real.getFreeSlots(...args);
          await new AppointmentsService(db, events, real).changeStatus(
            doctorUser,
            first.id,
            { status: 'confirmed' },
          );
          return slots;
        },
      } as AvailabilityService;

      const patientUser: AuthUser = {
        id: patients[1].userId,
        roles: ['patient'],
      };
      await expect(
        new AppointmentsService(db, events, confirmBetween).book(patientUser, {
          doctorId: doctor.id,
          startsAt,
        }),
      ).rejects.toThrow('Ce créneau n’est plus disponible');
      expect(await statuses()).toEqual(['confirmed']);
    }));
});
