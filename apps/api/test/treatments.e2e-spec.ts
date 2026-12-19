import { startOfTunisDay, tunisDate } from '../src/availability/tunis-time.js';
import type { AuthUser } from '../src/common/current-user.js';
import type { Prisma } from '../src/generated/prisma/client.js';
import { toSearchText } from '../src/medicines/search-text.js';
import type { PrismaService } from '../src/prisma/prisma.service.js';
import { TreatmentReminders } from '../src/treatments/treatment-reminders.js';
import { useRolledBack } from './rolled-back.js';
import { startApi } from './start-api.js';

const someone: AuthUser = { id: crypto.randomUUID(), roles: ['patient'] };
const valid = {
  name: 'Doliprane',
  dose: '1 comprimé',
  times: ['08:00', '20:00'],
  startDate: '2030-01-07',
};

describe('treatment requests', () => {
  it.each([
    { ...valid, times: [] },
    { ...valid, times: ['8:00'] },
    { ...valid, times: ['24:00'] },
    { ...valid, times: ['08:00', '08:00'] },
    { ...valid, times: Array.from({ length: 7 }, (_, i) => `0${i}:00`) },
    { ...valid, endDate: '2030-01-06' },
    { ...valid, startDate: '2030-02-30' },
    { ...valid, name: ' ' },
    { ...valid, dose: 'a\0' },
    { ...valid, unitsPerDose: 0 },
    { ...valid, unitsLeft: -1 },
    { ...valid, unitsLeft: 1.5 },
    { ...valid, medicineId: 'abc' },
    { ...valid, doctor: 'x' },
  ])('refuses %j', async (body) => {
    await (
      await startApi({}, someone)
    )
      .post('/treatments')
      .send(body)
      .expect(400);
  });

  it.each([
    ['our own rule', { ...valid, times: ['08:00', '08:00'] }, /une seule fois/],
    ['a rule of Zod', { ...valid, doctor: 'x' }, /Clé non reconnue/],
    ['a missing field', { ...valid, name: undefined }, /attendu/],
  ])('explains in French: %s', async (_, body, message) => {
    const api = await startApi({}, someone);
    const refused = await api.post('/treatments').send(body).expect(400);
    expect(refused.body.message.join()).toMatch(message);
  });

  it('is only for logged-in patients', async () => {
    await (await startApi({})).get('/treatments').expect(401);
    const doctor = { id: someone.id, roles: ['doctor' as const] };
    await (await startApi({}, doctor)).get('/treatments').expect(403);
  });

  it('refuses a bad intake', async () => {
    const api = await startApi({}, someone);
    const id = crypto.randomUUID();
    for (const body of [
      { scheduledAt: 'tomorrow', status: 'taken' },
      { scheduledAt: '2030-01-07T07:00:00Z', status: 'forgotten' },
      { scheduledAt: '2030-01-07T07:00:00Z' },
    ]) {
      await api.put(`/treatments/${id}/intakes`).send(body).expect(400);
    }
    await api.put('/treatments/x/intakes').send({}).expect(400);
  });
});

describe.skipIf(!process.env.DATABASE_URL)('treatments', () => {
  const rolledBack = useRolledBack();

  async function setup(tx: Prisma.TransactionClient) {
    const tag = crypto.randomUUID();
    const newPatient = async (who: string) => {
      const user = await tx.user.create({
        data: {
          email: `${who}-${tag}@test.invalid`,
          passwordHash: 'x',
          firstName: 'Test',
          lastName: who,
          roles: { create: { role: 'patient' } },
          patientProfile: { create: {} },
        },
      });
      const login: AuthUser = { id: user.id, roles: ['patient'] };
      return { user, api: await startApi(tx, login) };
    };
    const medicine = (name: string, stock: 'available' | 'out_of_stock') =>
      tx.medicine.create({
        data: {
          name: `${name}-${tag}`,
          molecule: `Molécule-${tag}`,
          dosage: '500 mg',
          form: 'comprimé',
          stock,
          searchText: toSearchText(name, tag),
        },
      });
    // Yesterday at noon in Tunis: always in the past and within a week.
    const yesterday = tunisDate(new Date(Date.now() - 24 * 60 * 60 * 1000));
    const noon = new Date(startOfTunisDay(yesterday).getTime() + 12 * 3600_000);
    const daily = { ...valid, times: ['12:00'], startDate: yesterday };
    return { newPatient, medicine, yesterday, noon, daily };
  }

  it('keeps each patient’s treatments to themselves', () =>
    rolledBack(async (tx) => {
      const { newPatient, daily, noon } = await setup(tx);
      const me = await newPatient('me');
      const other = await newPatient('other');
      const { body: created } = await me.api
        .post('/treatments')
        .send(daily)
        .expect(201);

      const { body } = await other.api.get('/treatments').expect(200);
      expect(body.current).toEqual([]);
      const id = created.id;
      await other.api
        .patch(`/treatments/${id}`)
        .send({ unitsLeft: 3 })
        .expect(404);
      await other.api.post(`/treatments/${id}/stop`).expect(404);
      await other.api
        .put(`/treatments/${id}/intakes`)
        .send({ scheduledAt: noon, status: 'taken' })
        .expect(404);
      const { body: mine } = await me.api.get('/treatments').expect(200);
      expect(mine.current.map((t: { id: string }) => t.id)).toEqual([id]);
    }));

  it('shows the stock of a known medicine and its other brands', () =>
    rolledBack(async (tx) => {
      const { newPatient, medicine, daily } = await setup(tx);
      const me = await newPatient('me');
      const missing = await medicine('Rare', 'out_of_stock');
      await medicine('Other', 'available');
      const { body } = await me.api
        .post('/treatments')
        .send({ ...daily, medicineId: missing.id })
        .expect(201);
      expect(body.medicine).toMatchObject({
        id: missing.id,
        stock: 'out_of_stock',
        alternativesAvailable: 1,
      });
      expect(body.medicine).not.toHaveProperty('molecule');
      await me.api
        .post('/treatments')
        .send({ ...daily, medicineId: crypto.randomUUID() })
        .expect(404);
    }));

  it('counts the units of the doses taken', () =>
    rolledBack(async (tx) => {
      const { newPatient, daily, noon } = await setup(tx);
      const me = await newPatient('me');
      const { body } = await me.api
        .post('/treatments')
        .send({ ...daily, unitsLeft: 30, unitsPerDose: 2 })
        .expect(201);
      const mark = (status: string | null, at: Date = noon) =>
        me.api
          .put(`/treatments/${body.id}/intakes`)
          .send({ scheduledAt: at.toISOString(), status });

      expect((await mark('taken').expect(200)).body.unitsLeft).toBe(28);
      // Saying it twice changes nothing.
      expect((await mark('taken').expect(200)).body.unitsLeft).toBe(28);
      expect((await mark('missed').expect(200)).body.unitsLeft).toBe(30);
      expect((await mark('taken').expect(200)).body.unitsLeft).toBe(28);
      expect((await mark(null).expect(200)).body.unitsLeft).toBe(30);
      expect(
        await tx.treatmentIntake.count({ where: { treatmentId: body.id } }),
      ).toBe(0);

      // Not a dose time, before the start, or tomorrow.
      await mark('taken', new Date(noon.getTime() + 60_000)).expect(400);
      await mark('taken', new Date(noon.getTime() - 24 * 3600_000)).expect(400);
      await mark('taken', new Date(noon.getTime() + 2 * 24 * 3600_000)).expect(
        400,
      );
    }));

  it('gives back only the units a dose really took', () =>
    rolledBack(async (tx) => {
      const { newPatient, daily, noon } = await setup(tx);
      const me = await newPatient('me');
      const { body } = await me.api
        .post('/treatments')
        .send({ ...daily, unitsLeft: 1, unitsPerDose: 2 })
        .expect(201);
      const mark = (status: string | null) =>
        me.api
          .put(`/treatments/${body.id}/intakes`)
          .send({ scheduledAt: noon.toISOString(), status });
      // Only 1 unit was there: the dose takes 1, and an undo gives back 1.
      expect((await mark('taken').expect(200)).body.unitsLeft).toBe(0);
      expect((await mark('taken').expect(200)).body.unitsLeft).toBe(0);
      expect((await mark(null).expect(200)).body.unitsLeft).toBe(1);
      expect((await mark('taken').expect(200)).body.unitsLeft).toBe(0);
      expect((await mark('missed').expect(200)).body.unitsLeft).toBe(1);
    }));

  it('stops a treatment once, and then refuses intakes', () =>
    rolledBack(async (tx) => {
      const { newPatient, daily, noon } = await setup(tx);
      const me = await newPatient('me');
      const { body } = await me.api.post('/treatments').send(daily).expect(201);
      const { body: stopped } = await me.api
        .post(`/treatments/${body.id}/stop`)
        .expect(201);
      expect(stopped.finished).toBe(true);
      await me.api.post(`/treatments/${body.id}/stop`).expect(409);
      await me.api
        .put(`/treatments/${body.id}/intakes`)
        .send({ scheduledAt: noon, status: 'taken' })
        .expect(409);
      const { body: list } = await me.api.get('/treatments').expect(200);
      expect(list.current).toEqual([]);
      expect(list.finished).toMatchObject([{ id: body.id }]);
    }));

  it('says once that the medicine is running out, and again after a refill', () =>
    rolledBack(async (tx) => {
      const { newPatient, medicine, daily, noon } = await setup(tx);
      const me = await newPatient('me');
      const missing = await medicine('Rare', 'out_of_stock');
      const { body } = await me.api
        .post('/treatments')
        .send({ ...daily, unitsLeft: 7, medicineId: missing.id })
        .expect(201);
      expect(body.runningOut).toBe(false);
      const mark = (status: string) =>
        me.api
          .put(`/treatments/${body.id}/intakes`)
          .send({ scheduledAt: noon, status })
          .expect(200);
      const notices = () =>
        tx.notification.findMany({
          where: { userId: me.user.id, type: 'treatment_refill' },
        });

      await mark('taken'); // 6 days left
      expect(await notices()).toHaveLength(0);
      await me.api
        .patch(`/treatments/${body.id}`)
        .send({ unitsLeft: 6 })
        .expect(200);
      const { body: low } = await mark('missed'); // back to 7, then:
      expect(low.unitsLeft).toBe(7);
      await me.api
        .patch(`/treatments/${body.id}`)
        .send({ unitsLeft: 5 })
        .expect(200);
      const { body: out } = await mark('taken'); // 4 days left
      expect(out).toMatchObject({
        unitsLeft: 4,
        daysLeft: 4,
        runningOut: true,
      });
      const sent = await notices();
      expect(sent).toHaveLength(1);
      expect(sent[0].content).toContain('4 jours');
      expect(sent[0].content).toContain('rupture');

      await mark('missed');
      await mark('taken');
      expect(await notices()).toHaveLength(1);
      // A refill: the next time it runs low, a new notice.
      await me.api
        .patch(`/treatments/${body.id}`)
        .send({ unitsLeft: 3 })
        .expect(200);
      await mark('missed');
      await mark('taken');
      expect(await notices()).toHaveLength(2);
    }));

  it('sends one reminder per dose, while nothing is said about it', () =>
    rolledBack(async (tx) => {
      const { newPatient } = await setup(tx);
      const me = await newPatient('me');
      const later = await newPatient('later');
      const stopped = await newPatient('stopped');
      const add = (api: typeof me.api, other = {}) =>
        api
          .post('/treatments')
          .send({ ...valid, times: ['08:00', '20:00'], ...other })
          .expect(201);
      const { body } = await add(me.api);
      await add(later.api, { startDate: '2030-01-09' });
      const { body: off } = await add(stopped.api);
      await stopped.api.post(`/treatments/${off.id}/stop`).expect(201);

      const reminders = new TreatmentReminders(tx as unknown as PrismaService);
      // 08:00 in Tunis is 07:00 UTC.
      const at = (time: string) => new Date(`2030-01-08T${time}:00Z`);
      const told = () =>
        tx.notification.findMany({
          where: {
            type: 'treatment_reminder',
            userId: { in: [me.user.id, later.user.id, stopped.user.id] },
          },
        });

      // Other treatments may be in the database: count this test's notices.
      await reminders.sendDue(at('06:59'));
      expect(await told()).toHaveLength(0);
      await reminders.sendDue(at('07:10'));
      await reminders.sendDue(at('07:20'));
      expect(await told()).toMatchObject([
        { userId: me.user.id, content: expect.stringContaining('Doliprane') },
      ]);

      // The evening dose was already marked: no reminder.
      await tx.treatmentIntake.create({
        data: {
          treatmentId: body.id,
          scheduledAt: at('19:00'),
          status: 'taken',
        },
      });
      await reminders.sendDue(at('19:05'));
      // Too late to be useful.
      await tx.treatmentIntake.deleteMany({ where: { treatmentId: body.id } });
      await reminders.sendDue(at('19:40'));
      expect(await told()).toHaveLength(1);
    }));
});
