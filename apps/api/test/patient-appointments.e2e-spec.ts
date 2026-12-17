import type {
  AppointmentStatus,
  Prisma,
} from '../src/generated/prisma/client.js';
import { useRolledBack } from './rolled-back.js';
import { startApi } from './start-api.js';

const anyId = '01a27b13-0000-7000-8000-000000000000';
const path = '/patients/me/appointments';

describe('patient appointments access', () => {
  it('needs a login', async () => {
    await (await startApi({})).get(path).expect(401);
  });

  it('is refused to a doctor', async () => {
    const api = await startApi({}, { id: anyId, roles: ['doctor'] });
    await api.get(path).expect(403);
  });

  it('refuses an unknown parameter', async () => {
    const api = await startApi({}, { id: anyId, roles: ['patient'] });
    await api.get(`${path}?page=2`).expect(400);
  });
});

describe.skipIf(!process.env.DATABASE_URL)('patient appointments', () => {
  const rolledBack = useRolledBack();
  const ids = (rows: { id: string }[]) => rows.map((row) => row.id);

  async function setup(tx: Prisma.TransactionClient) {
    const name = crypto.randomUUID();
    const newUser = () => ({
      create: {
        email: `${crypto.randomUUID()}@test.invalid`,
        passwordHash: 'x',
        firstName: 'Test',
        lastName: 'Test',
      },
    });
    const doctor = await tx.doctorProfile.create({
      data: {
        licenseNumber: name,
        user: newUser(),
        city: { create: { name, governorate: name } },
        specialty: { create: { name } },
      },
    });
    const patient = await tx.patientProfile.create({
      data: { user: newUser() },
    });
    const other = await tx.patientProfile.create({ data: { user: newUser() } });
    /** A 30-minute appointment with the test doctor. */
    const book = (
      status: AppointmentStatus,
      startsAt: string,
      patientId = patient.id,
    ) =>
      tx.appointment.create({
        data: {
          doctorId: doctor.id,
          patientId,
          status,
          startsAt: new Date(startsAt),
          endsAt: new Date(new Date(startsAt).getTime() + 30 * 60_000),
        },
      });
    const api = await startApi(tx, { id: patient.userId, roles: ['patient'] });
    return { doctor, other, book, api };
  }

  it('splits upcoming and history, each in its order, and shows only mine', () =>
    rolledBack(async (tx) => {
      const { doctor, other, book, api } = await setup(tx);
      const later = await book('confirmed', '2030-01-08T08:00:00.000Z');
      const sooner = await book('pending', '2030-01-07T08:00:00.000Z');
      const cancelled = await book('cancelled', '2030-01-09T08:00:00.000Z');
      const done = await book('completed', '2020-01-06T08:00:00.000Z');
      const unanswered = await book('pending', '2020-01-07T08:00:00.000Z');
      await book('pending', '2030-01-07T09:00:00.000Z', other.id);

      const { body } = await api.get(path).expect(200);

      expect(ids(body.upcoming)).toEqual([sooner.id, later.id]);
      expect(ids(body.history)).toEqual([cancelled.id, unanswered.id, done.id]);
      expect(body.upcoming[0]).toMatchObject({
        status: 'pending',
        startsAt: '2030-01-07T08:00:00.000Z',
        doctor: { id: doctor.id, specialty: { name: expect.any(String) } },
        nextStatuses: ['cancelled'],
      });
    }));

  it('keeps the newest 20 in the history', () =>
    rolledBack(async (tx) => {
      const { book, api } = await setup(tx);
      const days = Array.from({ length: 21 }, (_, i) => i + 1);
      const rows = [];
      for (const day of days) {
        const date = `2020-01-${String(day).padStart(2, '0')}T08:00:00.000Z`;
        rows.push(await book('cancelled', date));
      }

      const { body } = await api.get(path).expect(200);

      expect(body.history).toHaveLength(20);
      expect(body.history[0].id).toBe(rows[20].id);
      expect(ids(body.history)).not.toContain(rows[0].id);
    }));

  it('answers empty lists to a patient without a patient profile', () =>
    rolledBack(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: `${crypto.randomUUID()}@test.invalid`,
          passwordHash: 'x',
          firstName: 'Test',
          lastName: 'Test',
        },
      });
      const api = await startApi(tx, { id: user.id, roles: ['patient'] });
      await api.get(path).expect(200, { upcoming: [], history: [] });
    }));
});
