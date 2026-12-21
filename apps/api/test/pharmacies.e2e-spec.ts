import { tunisDate } from '../src/availability/tunis-time.js';
import type { AuthUser } from '../src/common/current-user.js';
import type { Prisma } from '../src/generated/prisma/client.js';
import { toSearchText } from '../src/medicines/search-text.js';
import { tunisClock } from '../src/pharmacies/opening.js';
import { useRolledBack } from './rolled-back.js';
import { startApi } from './start-api.js';

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const someone: AuthUser = { id: crypto.randomUUID(), roles: ['pharmacist'] };
const admin: AuthUser = { id: crypto.randomUUID(), roles: ['admin'] };
const anId = crypto.randomUUID();
const validPharmacy = {
  name: 'Pharmacie Test',
  cityId: 1,
  address: '1 rue de la Liberté',
  pharmacist: {
    firstName: 'Lina',
    lastName: 'Test',
    email: 'lina@example.test',
    password: 'motdepasse',
  },
};
/** The Tunis date `days` days from today, as YYYY-MM-DD. */
const dayFromToday = (days: number) =>
  tunisDate(new Date(Date.now() + days * DAY));

describe('pharmacy requests', () => {
  it.each([
    '?page=0',
    '?cityId=abc',
    '?open=yes',
    '?medicineId=123',
    '?q=a%00',
    '?q=a b c d e f',
    '?near=1',
  ])('refuses the search %s', async (query) => {
    await (await startApi({})).get(`/pharmacies${query}`).expect(400);
  });

  it.each([
    { hours: [{ weekday: 0, opensAt: '08:00', closesAt: '12:00' }] },
    { hours: [{ weekday: 1, opensAt: '8:00', closesAt: '12:00' }] },
    { hours: [{ weekday: 1, opensAt: '24:00', closesAt: '24:00' }] },
    { hours: [{ weekday: 1, opensAt: '12:00', closesAt: '08:00' }] },
    {
      hours: [
        { weekday: 1, opensAt: '08:00', closesAt: '13:00' },
        { weekday: 1, opensAt: '12:00', closesAt: '18:00' },
      ],
    },
    { hours: [], extra: true },
  ])('refuses the hours %j', async (body) => {
    await (
      await startApi({}, someone)
    )
      .put(`/pharmacies/${anId}/hours`)
      .send(body)
      .expect(400);
  });

  it.each([
    { date: '2030-02-30', from: '20:00', to: '08:00' },
    { date: '2030-01-07', from: '24:00', to: '08:00' },
    { date: '2030-01-07', from: '20:00' },
  ])('refuses the duty %j', async (body) => {
    await (
      await startApi({}, someone)
    )
      .post(`/pharmacies/${anId}/duties`)
      .send(body)
      .expect(400);
  });

  it.each([
    { ...validPharmacy, name: ' ' },
    { ...validPharmacy, cityId: '1' },
    { ...validPharmacy, phone: 'call me' },
    {
      ...validPharmacy,
      pharmacist: { ...validPharmacy.pharmacist, email: 'x' },
    },
    {
      ...validPharmacy,
      pharmacist: { ...validPharmacy.pharmacist, password: 'short' },
    },
  ])('refuses the new pharmacy %j', async (body) => {
    await (
      await startApi({}, admin)
    )
      .post('/pharmacies')
      .send(body)
      .expect(400);
  });

  it('keeps each route for its role', async () => {
    const nobody = await startApi({});
    await nobody.get('/pharmacies/mine').expect(401);
    await nobody.post('/pharmacies').send(validPharmacy).expect(401);
    const patient = await startApi({}, { id: anId, roles: ['patient'] });
    await patient.get('/pharmacies/mine').expect(403);
    await patient.get(`/pharmacies/${anId}/manage`).expect(403);
    await patient
      .put(`/pharmacies/${anId}/stock/${anId}`)
      .send({ status: 'low' })
      .expect(403);
    await patient.post('/pharmacies').send(validPharmacy).expect(403);
    // A pharmacist can't create pharmacies or accounts.
    const pharmacist = await startApi({}, someone);
    await pharmacist.post('/pharmacies').send(validPharmacy).expect(403);
    await pharmacist
      .post(`/pharmacies/${anId}/pharmacists`)
      .send(validPharmacy.pharmacist)
      .expect(403);
  });
});

describe.skipIf(!process.env.DATABASE_URL)('pharmacies', () => {
  const rolledBack = useRolledBack();

  async function setup(tx: Prisma.TransactionClient) {
    const tag = crypto.randomUUID().slice(0, 8);
    const city = await tx.city.create({
      data: { name: `Ville ${tag}`, governorate: 'Test' },
    });
    const pharmacy = (name: string) =>
      tx.pharmacy.create({
        data: { name: `${name} ${tag}`, cityId: city.id, address: '1 rue' },
      });
    const pharmacist = async (pharmacyId?: string): Promise<AuthUser> => {
      const user = await tx.user.create({
        data: {
          email: `ph-${crypto.randomUUID()}@example.test`,
          passwordHash: 'x',
          firstName: 'Ph',
          lastName: tag,
          roles: { create: { role: 'pharmacist' } },
          ...(pharmacyId ? { pharmacies: { create: { pharmacyId } } } : {}),
        },
      });
      return { id: user.id, roles: ['pharmacist'] };
    };
    const medicine = (name: string) => {
      const data = {
        name: `${name}-${tag}`,
        molecule: `Mol${tag}`,
        dosage: '1 g',
        form: 'comprimé',
        stock: 'available' as const,
      };
      return tx.medicine.create({
        data: { ...data, searchText: toSearchText(data.name, data.molecule) },
      });
    };
    const allWeek = (pharmacyId: string) =>
      tx.pharmacyHours.createMany({
        data: [1, 2, 3, 4, 5, 6, 7].map((weekday) => ({
          pharmacyId,
          weekday,
          opensAt: 0,
          closesAt: 1440,
        })),
      });
    return { tag, city, pharmacy, pharmacist, medicine, allWeek };
  }
  const names = (body: { items: { name: string }[] }) =>
    body.items.map((item) => item.name);

  it('finds pharmacies by city and name', () =>
    rolledBack(async (tx) => {
      const { tag, city, pharmacy } = await setup(tx);
      await pharmacy('Pharmacie du Lac');
      await pharmacy('Pharmacie Centrale');
      const api = await startApi(tx);
      const all = await api
        .get('/pharmacies')
        .query({ cityId: city.id })
        .expect(200);
      expect(names(all.body)).toEqual([
        `Pharmacie Centrale ${tag}`,
        `Pharmacie du Lac ${tag}`,
      ]);
      expect(all.body).toMatchObject({ total: 2, page: 1, pageSize: 20 });
      expect(all.body.items[0]).toMatchObject({
        address: '1 rue',
        city: { id: city.id, name: city.name },
        openNow: false,
        duty: null,
      });
      expect(all.body.items[0]).not.toHaveProperty('stock');
      const lac = await api
        .get('/pharmacies')
        .query({ q: `LAC ${tag}`, cityId: '' })
        .expect(200);
      expect(names(lac.body)).toEqual([`Pharmacie du Lac ${tag}`]);
      for (const q of ['%', '_']) {
        const none = await api
          .get('/pharmacies')
          .query({ q, cityId: city.id })
          .expect(200);
        expect(none.body.total).toBe(0);
      }
    }));

  it('says the same closing time in the search and on the page', () =>
    rolledBack(async (tx) => {
      const { city, pharmacy } = await setup(tx);
      const night = await pharmacy('Pharmacie de nuit');
      // Open since midnight, and on into tomorrow until 08:00.
      const { weekday } = tunisClock(new Date());
      await tx.pharmacyHours.createMany({
        data: [
          { weekday, opensAt: 0, closesAt: 1440 },
          { weekday: (weekday % 7) + 1, opensAt: 0, closesAt: 480 },
        ].map((hours) => ({ pharmacyId: night.id, ...hours })),
      });
      const api = await startApi(tx);
      const search = await api
        .get('/pharmacies')
        .query({ cityId: city.id })
        .expect(200);
      const page = await api.get(`/pharmacies/${night.id}`).expect(200);
      expect(search.body.items[0].closesAt).toBe('08:00');
      expect(page.body.closesAt).toBe('08:00');
    }));

  it('filters open and on-duty pharmacies', () =>
    rolledBack(async (tx) => {
      const { city, pharmacy, allWeek } = await setup(tx);
      const open = await pharmacy('A ouverte');
      await allWeek(open.id);
      const closed = await pharmacy('B fermée');
      await tx.pharmacyHours.create({
        data: { pharmacyId: closed.id, weekday: 1, opensAt: 0, closesAt: 1 },
      });
      const now = Date.now();
      const onDuty = await pharmacy('C de garde');
      await tx.pharmacyDuty.create({
        data: {
          pharmacyId: onDuty.id,
          startsAt: new Date(now - HOUR),
          endsAt: new Date(now + HOUR),
        },
      });
      const tonight = await pharmacy('D garde ce soir');
      await tx.pharmacyDuty.create({
        data: {
          pharmacyId: tonight.id,
          startsAt: new Date(now + 10 * HOUR),
          endsAt: new Date(now + 20 * HOUR),
        },
      });
      const later = await pharmacy('E garde plus tard');
      await tx.pharmacyDuty.create({
        data: {
          pharmacyId: later.id,
          startsAt: new Date(now + 2 * DAY),
          endsAt: new Date(now + 2 * DAY + HOUR),
        },
      });
      const api = await startApi(tx);
      const search = async (query: object) =>
        (
          await api
            .get('/pharmacies')
            .query({ cityId: city.id, ...query })
            .expect(200)
        ).body;

      const openNow = await search({ open: 'true' });
      expect(openNow.items.map((p: { id: string }) => p.id)).toEqual([
        open.id,
        onDuty.id,
      ]);
      expect(openNow.items[0]).toMatchObject({
        openNow: true,
        onDutyNow: false,
        // Open all day, every day: it never closes.
        closesAt: null,
      });
      expect(openNow.items[1]).toMatchObject({
        openNow: true,
        onDutyNow: true,
        closesAt: null,
      });
      const duty = await search({ duty: 'true' });
      expect(duty.items.map((p: { id: string }) => p.id)).toEqual([
        onDuty.id,
        tonight.id,
      ]);
      expect(Date.parse(duty.items[1].duty.startsAt)).toBe(now + 10 * HOUR);
      // "false" and an empty box are no filter.
      expect((await search({ open: 'false', duty: '' })).total).toBe(5);
    }));

  it('finds the pharmacies that have a medicine', () =>
    rolledBack(async (tx) => {
      const { city, pharmacy, medicine } = await setup(tx);
      const med = await medicine('Paradémo');
      const other = await medicine('Autre');
      const rows = await Promise.all(
        ['A', 'B', 'C', 'D'].map((name) => pharmacy(name)),
      );
      await tx.pharmacyStock.createMany({
        data: [
          { pharmacyId: rows[0].id, medicineId: med.id, status: 'available' },
          { pharmacyId: rows[1].id, medicineId: med.id, status: 'low' },
          {
            pharmacyId: rows[2].id,
            medicineId: med.id,
            status: 'out_of_stock',
          },
          { pharmacyId: rows[3].id, medicineId: other.id, status: 'available' },
        ],
      });
      const { body } = await (
        await startApi(tx)
      )
        .get('/pharmacies')
        .query({ cityId: city.id, medicineId: med.id })
        .expect(200);
      expect(body.items.map((p: { id: string }) => p.id)).toEqual([
        rows[0].id,
        rows[1].id,
      ]);
      expect(body.items[1].stock).toMatchObject({ status: 'low' });
      expect(body.items[1].stock.updatedAt).toEqual(expect.any(String));
    }));

  it('shows one pharmacy with its week and coming duties', () =>
    rolledBack(async (tx) => {
      const { pharmacy } = await setup(tx);
      const { id } = await pharmacy('Détail');
      await tx.pharmacyHours.createMany({
        data: [
          { pharmacyId: id, weekday: 2, opensAt: 900, closesAt: 1140 },
          { pharmacyId: id, weekday: 1, opensAt: 480, closesAt: 780 },
          { pharmacyId: id, weekday: 1, opensAt: 900, closesAt: 1140 },
        ],
      });
      const now = Date.now();
      const duty = (from: number) =>
        tx.pharmacyDuty.create({
          data: {
            pharmacyId: id,
            startsAt: new Date(now + from),
            endsAt: new Date(now + from + HOUR),
          },
        });
      await duty(-2 * HOUR); // over
      const soon = await duty(DAY);
      await duty(20 * DAY); // too far for the public page
      const api = await startApi(tx);
      const { body } = await api.get(`/pharmacies/${id}`).expect(200);
      expect(body.hours).toEqual([
        { weekday: 1, opensAt: '08:00', closesAt: '13:00' },
        { weekday: 1, opensAt: '15:00', closesAt: '19:00' },
        { weekday: 2, opensAt: '15:00', closesAt: '19:00' },
      ]);
      expect(body.duties.map((d: { id: string }) => d.id)).toEqual([soon.id]);
      expect(body).not.toHaveProperty('stock');
      await api.get(`/pharmacies/${anId}`).expect(404);
    }));

  it('lets a pharmacist manage only their own pharmacy', () =>
    rolledBack(async (tx) => {
      const { pharmacy, pharmacist, medicine } = await setup(tx);
      const mine = await pharmacy('Mienne');
      const theirs = await pharmacy('Autre');
      const me = await pharmacist(mine.id);
      await pharmacist(theirs.id);
      const med = await medicine('Stockdémo');
      const api = await startApi(tx, me);

      const list = await api.get('/pharmacies/mine').expect(200);
      expect(list.body.map((p: { id: string }) => p.id)).toEqual([mine.id]);
      await api.get(`/pharmacies/${mine.id}/manage`).expect(200);
      // Someone else's pharmacy, or none: always 404.
      for (const id of [theirs.id, anId]) {
        await api.get(`/pharmacies/${id}/manage`).expect(404);
        await api
          .put(`/pharmacies/${id}/hours`)
          .send({ hours: [] })
          .expect(404);
        await api
          .post(`/pharmacies/${id}/duties`)
          .send({ date: dayFromToday(1), from: '20:00', to: '08:00' })
          .expect(404);
        await api
          .put(`/pharmacies/${id}/stock/${med.id}`)
          .send({ status: 'low' })
          .expect(404);
        await api.delete(`/pharmacies/${id}/stock/${med.id}`).expect(404);
      }
      expect(
        await tx.pharmacyDuty.count({ where: { pharmacyId: theirs.id } }),
      ).toBe(0);
      expect(
        await tx.pharmacyStock.count({ where: { pharmacyId: theirs.id } }),
      ).toBe(0);
      // Someone with no pharmacy at all.
      const none = await startApi(tx, await pharmacist());
      expect((await none.get('/pharmacies/mine').expect(200)).body).toEqual([]);
    }));

  it('replaces the opening hours', () =>
    rolledBack(async (tx) => {
      const { pharmacy, pharmacist } = await setup(tx);
      const { id } = await pharmacy('Horaires');
      const api = await startApi(tx, await pharmacist(id));
      const week = {
        hours: [
          { weekday: 1, opensAt: '08:00', closesAt: '13:00' },
          { weekday: 1, opensAt: '15:00', closesAt: '19:30' },
          { weekday: 6, opensAt: '20:00', closesAt: '24:00' },
          { weekday: 7, opensAt: '00:00', closesAt: '08:00' },
        ],
      };
      const first = await api.put(`/pharmacies/${id}/hours`).send(week);
      expect(first.status).toBe(200);
      expect(first.body.hours).toEqual(week.hours);
      const second = await api
        .put(`/pharmacies/${id}/hours`)
        .send({ hours: [week.hours[0]] })
        .expect(200);
      expect(second.body.hours).toEqual([week.hours[0]]);
      expect(await tx.pharmacyHours.count({ where: { pharmacyId: id } })).toBe(
        1,
      );
      await api.put(`/pharmacies/${id}/hours`).send({ hours: [] }).expect(200);
      expect(await tx.pharmacyHours.count({ where: { pharmacyId: id } })).toBe(
        0,
      );
    }));

  it('plans and removes duties', () =>
    rolledBack(async (tx) => {
      const { pharmacy, pharmacist } = await setup(tx);
      const { id } = await pharmacy('Gardes');
      const me = await pharmacist(id);
      const api = await startApi(tx, me);
      const date = dayFromToday(2);

      const night = await api
        .post(`/pharmacies/${id}/duties`)
        .send({ date, from: '20:00', to: '08:00' })
        .expect(201);
      // 20:00 in Tunis is 19:00 UTC; it ends at 08:00 the next morning.
      expect(night.body.startsAt).toBe(`${date}T19:00:00.000Z`);
      expect(
        Date.parse(night.body.endsAt) - Date.parse(night.body.startsAt),
      ).toBe(12 * HOUR);
      const conflict = await api
        .post(`/pharmacies/${id}/duties`)
        .send({ date, from: '23:00', to: '23:30' })
        .expect(409);
      expect(conflict.body.message).toMatch(/chevauche/);
      // The test transaction still works after the refused duty.
      await api
        .post(`/pharmacies/${id}/duties`)
        .send({ date: dayFromToday(3), from: '08:00', to: '08:00' })
        .expect(201);
      await api
        .post(`/pharmacies/${id}/duties`)
        .send({ date: dayFromToday(-2), from: '08:00', to: '12:00' })
        .expect(400);
      await api
        .post(`/pharmacies/${id}/duties`)
        .send({ date: dayFromToday(95), from: '08:00', to: '12:00' })
        .expect(400);

      const managed = await api.get(`/pharmacies/${id}/manage`).expect(200);
      expect(managed.body.duties).toHaveLength(2);
      const other = await startApi(tx, await pharmacist());
      await other
        .delete(`/pharmacies/${id}/duties/${night.body.id}`)
        .expect(404);
      await api.delete(`/pharmacies/${id}/duties/${night.body.id}`).expect(204);
      await api.delete(`/pharmacies/${id}/duties/${night.body.id}`).expect(404);
      expect(await tx.pharmacyDuty.count({ where: { pharmacyId: id } })).toBe(
        1,
      );
    }));

  it('keeps the stock of the pharmacy', () =>
    rolledBack(async (tx) => {
      const { pharmacy, pharmacist, medicine } = await setup(tx);
      const { id } = await pharmacy('Stock');
      const api = await startApi(tx, await pharmacist(id));
      const b = await medicine('Bdémo');
      const a = await medicine('Ademo');

      const set = await api
        .put(`/pharmacies/${id}/stock/${b.id}`)
        .send({ status: 'available' })
        .expect(200);
      expect(set.body).toMatchObject({
        status: 'available',
        medicine: { id: b.id, name: b.name, dosage: '1 g' },
      });
      await api
        .put(`/pharmacies/${id}/stock/${a.id}`)
        .send({ status: 'low' })
        .expect(200);
      await api
        .put(`/pharmacies/${id}/stock/${b.id}`)
        .send({ status: 'out_of_stock' })
        .expect(200);
      const { body } = await api.get(`/pharmacies/${id}/manage`).expect(200);
      expect(
        body.stock.map((row: { medicine: { id: string }; status: string }) => [
          row.medicine.id,
          row.status,
        ]),
      ).toEqual([
        [a.id, 'low'],
        [b.id, 'out_of_stock'],
      ]);
      await api
        .put(`/pharmacies/${id}/stock/${anId}`)
        .send({ status: 'low' })
        .expect(404);
      await api.delete(`/pharmacies/${id}/stock/${a.id}`).expect(204);
      expect(await tx.pharmacyStock.count({ where: { pharmacyId: id } })).toBe(
        1,
      );
      // The national status of the medicine is not changed.
      expect(
        (await tx.medicine.findUniqueOrThrow({ where: { id: b.id } })).stock,
      ).toBe('available');
    }));

  it('lets the admin create a pharmacy and its pharmacists', () =>
    rolledBack(async (tx) => {
      const { tag, city } = await setup(tx);
      const adminUser = await tx.user.create({
        data: {
          email: `admin-${tag}@example.test`,
          passwordHash: 'x',
          firstName: 'Ad',
          lastName: 'Min',
          roles: { create: { role: 'admin' } },
        },
      });
      const me: AuthUser = { id: adminUser.id, roles: ['admin'] };
      const api = await startApi(tx, me);
      const email = `lina-${tag}@example.test`;
      const body = {
        ...validPharmacy,
        cityId: city.id,
        phone: '+216 71 000 000',
        pharmacist: { ...validPharmacy.pharmacist, email: email.toUpperCase() },
      };
      const created = await api.post('/pharmacies').send(body).expect(201);
      expect(created.body).toMatchObject({
        name: 'Pharmacie Test',
        phone: '+216 71 000 000',
        city: { id: city.id },
        pharmacists: [{ email, firstName: 'Lina' }],
      });
      const user = await tx.user.findUniqueOrThrow({
        where: { email },
        include: { roles: true, pharmacies: true },
      });
      expect(user.roles.map((row) => row.role)).toEqual(['pharmacist']);
      expect(user.pharmacies.map((row) => row.pharmacyId)).toEqual([
        created.body.id,
      ]);
      expect(user.passwordHash).not.toBe(validPharmacy.pharmacist.password);
      const actions = await tx.auditLog.findMany({
        where: { actorId: me.id },
        orderBy: { createdAt: 'asc' },
      });
      expect(actions.map((row) => row.action).sort()).toEqual([
        'pharmacist.created',
        'pharmacy.created',
      ]);

      // The same email again: 409, and no second pharmacy.
      const again = await api.post('/pharmacies').send(body).expect(409);
      expect(again.body.message).toBe('Cet email est déjà utilisé');
      expect(await tx.pharmacy.count({ where: { cityId: city.id } })).toBe(1);
      await api
        .post('/pharmacies')
        .send({ ...body, cityId: 2_000_000_000 })
        .expect(400);

      const second = await api
        .post(`/pharmacies/${created.body.id}/pharmacists`)
        .send({
          ...validPharmacy.pharmacist,
          email: `sami-${tag}@example.test`,
        })
        .expect(201);
      expect(
        await tx.pharmacyStaff.count({
          where: { pharmacyId: created.body.id },
        }),
      ).toBe(2);
      await api
        .post(`/pharmacies/${anId}/pharmacists`)
        .send({ ...validPharmacy.pharmacist, email: `x-${tag}@example.test` })
        .expect(404);
      const asSecond = await startApi(tx, {
        id: second.body.id,
        roles: ['pharmacist'],
      });
      const mine = await asSecond.get('/pharmacies/mine').expect(200);
      expect(mine.body.map((p: { id: string }) => p.id)).toEqual([
        created.body.id,
      ]);
    }));
});
