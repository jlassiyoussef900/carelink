import type { Prisma, StockStatus } from '../src/generated/prisma/client.js';
import { toSearchText } from '../src/medicines/search-text.js';
import { useRolledBack } from './rolled-back.js';
import { startApi } from './start-api.js';

describe('medicine requests', () => {
  it.each(['?q=a&page=2', `?q=${'a'.repeat(101)}`, '?q=a%00', '?q=a&q=b'])(
    'refuses %s',
    async (query) => {
      await (await startApi({})).get(`/medicines${query}`).expect(400);
    },
  );

  it('refuses an id that is not a UUID', async () => {
    await (await startApi({})).get('/medicines/123').expect(400);
  });
});

describe.skipIf(!process.env.DATABASE_URL)('medicines', () => {
  const rolledBack = useRolledBack();

  /** A molecule of its own, so the demo data never gets in the way. */
  function setup(tx: Prisma.TransactionClient) {
    const molecule = `Molécule${crypto.randomUUID().slice(0, 8)}`;
    const add = (
      name: string,
      stock: StockStatus = 'available',
      other: { molecule?: string; dosage?: string; form?: string } = {},
    ) => {
      const data = {
        name: `${name}-${crypto.randomUUID()}`,
        molecule,
        dosage: '500 mg',
        form: 'comprimé',
        stock,
        ...other,
      };
      return tx.medicine.create({
        data: { ...data, searchText: toSearchText(data.name, data.molecule) },
      });
    };
    return { molecule, add };
  }
  const ids = (rows: { id: string }[]) => rows.map((row) => row.id);

  it('finds a medicine by brand or molecule, without accents', () =>
    rolledBack(async (tx) => {
      const { molecule, add } = setup(tx);
      const { id, name } = await add('Testé');
      const api = await startApi(tx);
      for (const q of [
        molecule,
        molecule.toUpperCase().replace('É', 'e'),
        name.replace('é', 'E'),
        `${molecule} test`,
      ]) {
        const { body } = await api.get('/medicines').query({ q }).expect(200);
        expect(body.total).toBe(1);
        expect(ids(body.items)).toEqual([id]);
        expect(body.items[0]).not.toHaveProperty('searchText');
      }
      const none = await api
        .get('/medicines')
        .query({ q: `${molecule} other` })
        .expect(200);
      expect(none.body).toEqual({ items: [], total: 0 });
    }));

  it('takes % and _ as ordinary characters', () =>
    rolledBack(async (tx) => {
      await setup(tx).add('Any');
      const api = await startApi(tx);
      for (const q of ['%', '_', '\\']) {
        const { body } = await api.get('/medicines').query({ q }).expect(200);
        expect(body.total).toBe(0);
      }
    }));

  it('only suggests the same molecule, dosage and form, in stock first', () =>
    rolledBack(async (tx) => {
      const { add } = setup(tx);
      const medicine = await add('A', 'out_of_stock');
      const out = await add('B', 'out_of_stock');
      const low = await add('C', 'low');
      const available = await add('D');
      await add('E', 'available', { dosage: '1 g' });
      await add('F', 'available', { form: 'gélule' });
      await add('G', 'available', { molecule: crypto.randomUUID() });

      const { body } = await (
        await startApi(tx)
      )
        .get(`/medicines/${medicine.id}`)
        .expect(200);
      expect(body).toMatchObject({ id: medicine.id, stock: 'out_of_stock' });
      expect(ids(body.alternatives)).toEqual(ids([available, low, out]));
    }));

  it('answers 404 for an unknown medicine', () =>
    rolledBack(async (tx) => {
      await (
        await startApi(tx)
      )
        .get('/medicines/01a27b13-0000-7000-8000-000000000000')
        .expect(404);
    }));
});
