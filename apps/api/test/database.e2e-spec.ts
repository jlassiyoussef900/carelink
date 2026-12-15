import { PrismaPg } from '@prisma/adapter-pg';
import {
  PrismaClient,
  type AppointmentStatus,
  type Prisma,
} from '../src/generated/prisma/client.js';

const connectionString = process.env.DATABASE_URL;

class Rollback extends Error {}

// Runs on the shared database, so every test is rolled back and leaves nothing.
describe.skipIf(!connectionString)('database rules', () => {
  let prisma: PrismaClient;

  beforeAll(() => {
    prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
  });
  afterAll(() => prisma.$disconnect());

  async function rolledBack(
    test: (tx: Prisma.TransactionClient) => Promise<void>,
  ) {
    await prisma
      .$transaction(
        async (tx) => {
          await test(tx);
          throw new Rollback();
        },
        { timeout: 25_000 },
      )
      .catch((error: unknown) => {
        if (!(error instanceof Rollback)) throw error;
      });
  }

  function createUser(tx: Prisma.TransactionClient, email?: string) {
    return tx.user.create({
      data: {
        email: email ?? `${crypto.randomUUID()}@test.invalid`,
        passwordHash: 'x',
        firstName: 'Test',
        lastName: 'Test',
      },
    });
  }

  async function createDoctor(tx: Prisma.TransactionClient) {
    const name = crypto.randomUUID();
    const doctor = await tx.doctorProfile.create({
      data: {
        licenseNumber: name,
        user: { connect: { id: (await createUser(tx)).id } },
        city: { create: { name, governorate: name } },
        specialty: { create: { name } },
      },
    });
    return doctor.id;
  }

  async function createPatient(tx: Prisma.TransactionClient) {
    const { id: userId } = await createUser(tx);
    return (await tx.patientProfile.create({ data: { userId } })).id;
  }

  async function setup(tx: Prisma.TransactionClient) {
    const patientId = await createPatient(tx);
    const doctorId = await createDoctor(tx);
    const book = (
      start: string,
      end: string,
      status: AppointmentStatus,
      doctor = doctorId,
    ) =>
      tx.appointment.create({
        data: {
          patientId,
          doctorId: doctor,
          startsAt: new Date(`2030-01-07T${start}:00Z`),
          endsAt: new Date(`2030-01-07T${end}:00Z`),
          status,
        },
      });
    return { doctorId, book };
  }

  const overlap = /appointments_no_doctor_overlap/;

  it.each(['confirmed', 'checked_in', 'in_progress', 'completed'] as const)(
    'rejects a confirmed appointment that overlaps a %s one',
    (status) =>
      rolledBack(async (tx) => {
        const { book } = await setup(tx);
        await book('09:00', '09:30', status);
        await expect(book('09:15', '09:45', 'confirmed')).rejects.toThrow(
          overlap,
        );
      }),
  );

  it('rejects confirming the second request for a slot', () =>
    rolledBack(async (tx) => {
      const { book } = await setup(tx);
      const first = await book('09:00', '09:30', 'pending');
      const second = await book('09:00', '09:30', 'pending');
      const confirm = (id: string) =>
        tx.appointment.update({ where: { id }, data: { status: 'confirmed' } });
      await confirm(first.id);
      await expect(confirm(second.id)).rejects.toThrow(overlap);
    }));

  it.each(['cancelled', 'no_show', 'rescheduled'] as const)(
    'frees the slot of a %s appointment',
    (status) =>
      rolledBack(async (tx) => {
        const { book } = await setup(tx);
        await book('09:00', '09:30', status);
        await expect(
          book('09:00', '09:30', 'confirmed'),
        ).resolves.toBeDefined();
      }),
  );

  it('allows back-to-back appointments, and the same time with another doctor', () =>
    rolledBack(async (tx) => {
      const { book } = await setup(tx);
      const otherDoctor = await createDoctor(tx);
      await book('09:00', '09:30', 'confirmed');
      await book('09:30', '10:00', 'confirmed');
      await expect(
        book('09:00', '09:30', 'confirmed', otherDoctor),
      ).resolves.toBeDefined();
    }));

  it('rejects an appointment that ends before it starts', () =>
    rolledBack(async (tx) => {
      const { book } = await setup(tx);
      await expect(book('10:00', '09:30', 'pending')).rejects.toThrow(
        /appointments_ends_after_start/,
      );
    }));

  it.each([
    [
      'overlapping periods',
      { weekday: 1, startMinute: 600, endMinute: 780 },
      /availabilities_no_overlap/,
    ],
    [
      'weekday 0',
      { weekday: 0, startMinute: 600, endMinute: 780 },
      /availabilities_valid_weekday/,
    ],
    [
      'a period past midnight',
      { weekday: 2, startMinute: 1400, endMinute: 1500 },
      /availabilities_valid_period/,
    ],
    [
      'a slot longer than its period',
      { weekday: 2, startMinute: 600, endMinute: 620 },
      /availabilities_valid_slot/,
    ],
  ])('rejects availability with %s', (_, data, constraint) =>
    rolledBack(async (tx) => {
      const { doctorId } = await setup(tx);
      await tx.availability.create({
        data: { doctorId, weekday: 1, startMinute: 540, endMinute: 720 },
      });
      await expect(
        tx.availability.create({ data: { doctorId, ...data } }),
      ).rejects.toThrow(constraint);
    }),
  );

  it('stores times in UTC', () =>
    rolledBack(async (tx) => {
      const { book } = await setup(tx);
      const { id } = await book('09:00', '09:30', 'pending');
      const [row] = await tx.$queryRaw<{ utc: string }[]>`
        SELECT to_char(starts_at AT TIME ZONE 'UTC', 'HH24:MI') AS utc
        FROM appointments WHERE id = ${id}::uuid`;
      expect(row.utc).toBe('09:00');
    }));

  it('rejects an email that is not lowercase', () =>
    rolledBack(async (tx) => {
      await expect(createUser(tx, 'Sami@test.invalid')).rejects.toThrow(
        /users_email_lowercase/,
      );
    }));
});
