import type {
  AppointmentStatus,
  Prisma,
} from '../src/generated/prisma/client.js';
import { isOverlapError } from '../src/prisma/errors.js';
import { useRolledBack } from './rolled-back.js';
import { startApi } from './start-api.js';

const anyId = '01a27b13-0000-7000-8000-000000000000';
const path = '/doctors/me/availability';
const morning = { weekday: 1, startMinute: 540, endMinute: 600 };

describe('availability access', () => {
  it.each(['get', 'put'] as const)('%s needs a login', async (verb) => {
    await (await startApi({}))[verb](path).expect(401);
  });

  it.each(['get', 'put'] as const)(
    '%s is refused to a patient',
    async (verb) => {
      const api = await startApi({}, { id: anyId, roles: ['patient'] });
      await api[verb](path).expect(403);
    },
  );

  it.each([
    [
      'overlapping periods',
      {
        slotMinutes: 30,
        periods: [morning, { ...morning, startMinute: 570, endMinute: 660 }],
      },
    ],
    [
      'a period that ends before it starts',
      { slotMinutes: 30, periods: [{ ...morning, endMinute: 500 }] },
    ],
    [
      'a period shorter than one appointment',
      { slotMinutes: 90, periods: [morning] },
    ],
    [
      'a period that ends after midnight',
      { slotMinutes: 30, periods: [{ ...morning, endMinute: 1441 }] },
    ],
    ['weekday 8', { slotMinutes: 30, periods: [{ ...morning, weekday: 8 }] }],
    ["another doctor's id", { slotMinutes: 30, periods: [], doctorId: anyId }],
  ])('rejects %s', async (_, body) => {
    const api = await startApi({}, { id: anyId, roles: ['doctor'] });
    await api.put(path).send(body).expect(400);
  });

  it.each([
    'from=07/01/2030',
    'from=2030-02-30',
    'days=0',
    'days=400',
    'day=7',
  ])('rejects slots with %s', async (query) => {
    const api = await startApi({});
    await api.get(`/doctors/${anyId}/slots?${query}`).expect(400);
  });
});

describe.skipIf(!process.env.DATABASE_URL)('availability', () => {
  const rolledBack = useRolledBack();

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
        verificationStatus: 'verified',
        user: newUser(),
        city: { create: { name, governorate: name } },
        specialty: { create: { name } },
      },
    });
    const patient = await tx.patientProfile.create({
      data: { user: newUser() },
    });
    const api = await startApi(tx, { id: doctor.userId, roles: ['doctor'] });
    const book = (status: AppointmentStatus) =>
      tx.appointment.create({
        data: {
          doctorId: doctor.id,
          patientId: patient.id,
          // Monday 09:00 to 09:30 in Tunis.
          startsAt: new Date('2030-01-07T08:00:00Z'),
          endsAt: new Date('2030-01-07T08:30:00Z'),
          status,
        },
      });
    const slots = async () => {
      const { body } = await api
        .get(`/doctors/${doctor.id}/slots?from=2030-01-07&days=7`)
        .expect(200);
      return body.map((slot: { startsAt: string }) => slot.startsAt);
    };
    return { api, doctor, book, slots };
  }

  it('saves the week and replaces it the next time', () =>
    rolledBack(async (tx) => {
      const { api } = await setup(tx);
      await api.get(path).expect(200, { slotMinutes: 30, periods: [] });

      const first = {
        slotMinutes: 20,
        periods: [morning, { ...morning, weekday: 3 }],
      };
      await api.put(path).send(first).expect(200, first);
      // Until midnight.
      const evening = { weekday: 1, startMinute: 1200, endMinute: 1440 };
      const second = { slotMinutes: 30, periods: [morning, evening] };
      await api.put(path).send(second).expect(200, second);
      await api.get(path).expect(200, second);
    }));

  it.each([
    ['confirmed', false],
    ['checked_in', false],
    ['in_progress', false],
    ['completed', false],
    ['pending', true],
    ['cancelled', true],
    ['no_show', true],
    ['rescheduled', true],
  ] as const)('with a %s appointment, the slot is free: %s', (status, free) =>
    rolledBack(async (tx) => {
      const { api, book, slots } = await setup(tx);
      await api
        .put(path)
        .send({ slotMinutes: 30, periods: [morning] })
        .expect(200);
      await book(status);
      const second = '2030-01-07T08:30:00.000Z';
      expect(await slots()).toEqual(
        free ? ['2030-01-07T08:00:00.000Z', second] : [second],
      );
    }),
  );

  it('hides the slots of a doctor who is not verified', () =>
    rolledBack(async (tx) => {
      const { api, doctor } = await setup(tx);
      await tx.doctorProfile.update({
        where: { id: doctor.id },
        data: { verificationStatus: 'pending' },
      });
      await api.get(`/doctors/${doctor.id}/slots`).expect(404);
    }));

  it('asks a doctor without a profile to fill it in first', () =>
    rolledBack(async (tx) => {
      const api = await startApi(tx, { id: anyId, roles: ['doctor'] });
      await api.get(path).expect(404);
      await api.put(path).send({ slotMinutes: 30, periods: [] }).expect(404);
    }));

  it('recognises the double-booking error of the database', () =>
    rolledBack(async (tx) => {
      const { book } = await setup(tx);
      await book('confirmed');
      const error = await book('confirmed').catch((caught: unknown) => caught);
      expect(isOverlapError(error)).toBe(true);
    }));
});
