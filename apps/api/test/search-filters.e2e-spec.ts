import type { Prisma } from '../src/generated/prisma/client.js';
import { useRolledBack } from './rolled-back.js';
import { startApi } from './start-api.js';

const day = 24 * 60 * 60 * 1000;
const inDays = (count: number) => new Date(Date.now() + count * day);

type Found = {
  total: number;
  items: { id: string; lastName: string; nextSlot: string | null }[];
};

describe.skipIf(!process.env.DATABASE_URL)('search filters', () => {
  const rolledBack = useRolledBack();

  /** Doctors of one new specialty, so no other doctor is in the results. */
  async function setup(tx: Prisma.TransactionClient) {
    const name = crypto.randomUUID();
    const city = await tx.city.create({ data: { name, governorate: name } });
    const specialty = await tx.specialty.create({ data: { name } });
    const newDoctor = async (
      lastName: string,
      data: Partial<Prisma.DoctorProfileUncheckedCreateInput> = {},
    ) => {
      const user = await tx.user.create({
        data: {
          email: `${crypto.randomUUID()}@test.invalid`,
          passwordHash: 'x',
          firstName: 'Test',
          lastName,
          roles: { create: { role: 'doctor' } },
        },
      });
      return tx.doctorProfile.create({
        data: {
          userId: user.id,
          cityId: city.id,
          specialtyId: specialty.id,
          licenseNumber: crypto.randomUUID(),
          verificationStatus: 'verified',
          ...data,
        },
      });
    };
    const api = await startApi(tx);
    const search = async (query: Record<string, string> = {}) => {
      const { body } = await api
        .get('/doctors')
        .query({ specialtyId: String(specialty.id), ...query })
        .expect(200);
      return body as Found;
    };
    const names = async (query?: Record<string, string>) =>
      (await search(query)).items.map(({ lastName }) => lastName);
    return { api, newDoctor, search, names };
  }

  /** Every day, all day. */
  const always = {
    create: [1, 2, 3, 4, 5, 6, 7].map((weekday) => ({
      weekday,
      startMinute: 0,
      endMinute: 1440,
      slotMinutes: 30,
    })),
  };

  it('shows the next free slot, and filters and sorts by it', () =>
    rolledBack(async (tx) => {
      const { api, newDoctor, search, names } = await setup(tx);
      await newDoctor('Away', {
        availabilities: always,
        timeOff: { create: { startsOn: inDays(-2), endsOn: inDays(9) } },
      });
      await newDoctor('Busy');
      const free = await newDoctor('Free', { availabilities: always });

      const byName = await search();
      expect(byName.items.map((d) => d.lastName)).toEqual([
        'Away',
        'Busy',
        'Free',
      ]);
      expect(byName.items[1].nextSlot).toBeNull();
      for (const { id, nextSlot } of [byName.items[0], byName.items[2]]) {
        const { body: slots } = await api
          .get(`/doctors/${id}/slots?days=14`)
          .expect(200);
        expect(nextSlot).toBe(slots[0].startsAt);
      }

      expect(await names({ sort: 'nextSlot' })).toEqual([
        'Free',
        'Away',
        'Busy',
      ]);
      const week = await search({ within: '7' });
      expect(week).toMatchObject({ total: 1, items: [{ lastName: 'Free' }] });

      // A confirmed appointment takes the slot, also here.
      const user = await tx.user.create({
        data: {
          firstName: 'Test',
          lastName: 'Patient',
          patientProfile: { create: {} },
        },
        include: { patientProfile: true },
      });
      const startsAt = new Date(week.items[0].nextSlot!);
      await tx.appointment.create({
        data: {
          patientId: user.patientProfile!.id,
          doctorId: free.id,
          startsAt,
          endsAt: new Date(startsAt.getTime() + 30 * 60_000),
          status: 'confirmed',
        },
      });
      const after = await search({ within: '7' });
      expect(new Date(after.items[0].nextSlot!).getTime()).toBeGreaterThan(
        startsAt.getTime(),
      );
    }));

  it('filters by language and consultation type', () =>
    rolledBack(async (tx) => {
      const { newDoctor, names } = await setup(tx);
      await newDoctor('A', { languages: ['ar', 'it'] });
      await newDoctor('B', {
        languages: ['ar'],
        consultationTypes: ['clinic', 'home'],
      });
      expect(await names({ language: 'ar' })).toEqual(['A', 'B']);
      expect(await names({ language: 'it' })).toEqual(['A']);
      expect(await names({ language: 'de' })).toEqual([]);
      expect(await names({ consultationType: 'home' })).toEqual(['B']);
      expect(await names({ consultationType: 'clinic' })).toEqual(['A', 'B']);
      expect(await names({ language: 'it', consultationType: 'home' })).toEqual(
        [],
      );
    }));

  it('cuts the sorted results into pages without overlap', () =>
    rolledBack(async (tx) => {
      const { newDoctor, search } = await setup(tx);
      for (let i = 10; i < 31; i++) await newDoctor(`D${i}`);
      await newDoctor('Last', { availabilities: always });
      const first = await search({ sort: 'nextSlot' });
      const second = await search({ sort: 'nextSlot', page: '2' });
      expect(first.total).toBe(22);
      expect(first.items).toHaveLength(20);
      expect(first.items[0].lastName).toBe('Last');
      expect(second.items.map((d) => d.lastName)).toEqual(['D29', 'D30']);
    }));
});
