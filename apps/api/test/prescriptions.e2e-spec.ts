import type { AuthUser } from '../src/common/current-user.js';
import type { StockStatus } from '../src/generated/prisma/client.js';
import { toSearchText } from '../src/medicines/search-text.js';
import { PrescriptionReader } from '../src/prescriptions/prescription-reader.js';
import { useRolledBack } from './rolled-back.js';
import { startApi } from './start-api.js';

const user: AuthUser = {
  id: '01a27b13-0000-7000-8000-000000000000',
  roles: ['patient'],
};
const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

describe('prescription scan', () => {
  // The real one costs money.
  const read = vi.spyOn(PrescriptionReader.prototype, 'read');
  beforeEach(() => {
    read.mockReset();
    read.mockResolvedValue([]);
  });

  it('needs a login', async () => {
    const api = await startApi({});
    await api.post('/prescriptions/scan').expect(401);
    await api.post('/prescriptions/check').expect(401);
    expect(read).not.toHaveBeenCalled();
  });

  it('reads a photo, whatever type the browser says it has', async () => {
    const medicines = [{ name: 'Amoxidemo', dosage: '1 g', certain: true }];
    read.mockResolvedValue(medicines);
    const api = await startApi({}, user);
    await api
      .post('/prescriptions/scan')
      .attach('photo', png, { filename: 'a.txt', contentType: 'text/plain' })
      .expect(200, { medicines });
    expect(read).toHaveBeenCalledWith(png, 'image/png');
  });

  it('refuses anything else before asking the AI', async () => {
    const api = await startApi({}, user);
    await api.post('/prescriptions/scan').expect(400);
    await api
      .post('/prescriptions/scan')
      .attach('photo', Buffer.from('<svg/>'), 'a.png')
      .expect(400);
    const big = Buffer.concat([png, Buffer.alloc(5 * 1024 * 1024)]);
    await api
      .post('/prescriptions/scan')
      .attach('photo', big, 'a.png')
      .expect(413);
    expect(read).not.toHaveBeenCalled();
  });

  it('allows 5 scans a minute', async () => {
    const api = await startApi({}, user);
    const scan = () =>
      api.post('/prescriptions/scan').attach('photo', png, 'a.png');
    for (let i = 0; i < 5; i++) await scan().expect(200);
    await scan().expect(429);
    expect(read).toHaveBeenCalledTimes(5);
  });

  it.each([
    { medicines: [] },
    { medicines: [{ name: 'A', dosage: ' ' }] },
    { medicines: [{ name: 'A', dosage: '1 g', patient: 'x' }] },
    { medicines: Array(16).fill({ name: 'A', dosage: '1 g' }) },
  ])('refuses to check %j', async (body) => {
    const api = await startApi({}, user);
    await api.post('/prescriptions/check').send(body).expect(400);
  });
});

describe.skipIf(!process.env.DATABASE_URL)('prescription check', () => {
  const rolledBack = useRolledBack();

  it('only finds the exact name and dosage', () =>
    rolledBack(async (tx) => {
      const molecule = `Molécule${crypto.randomUUID()}`;
      const add = (name: string, dosage: string, stock: StockStatus) =>
        tx.medicine.create({
          data: {
            name,
            molecule,
            dosage,
            form: 'comprimé',
            stock,
            searchText: toSearchText(name, molecule),
          },
        });
      const brand = `Marque${crypto.randomUUID()}`;
      const wanted = await add(brand, '1 g', 'out_of_stock');
      const other = await add(`${brand}Plus`, '1 g', 'available');
      await add(brand, '500 mg', 'available');

      const api = await startApi(tx, user);
      const check = async (name: string, dosage: string) => {
        const { body } = await api
          .post('/prescriptions/check')
          .send({ medicines: [{ name, dosage }] })
          .expect(200);
        return body.items[0];
      };
      expect(await check(brand.toUpperCase(), '1000mg')).toMatchObject({
        dosage: '1000mg',
        matches: [{ id: wanted.id, alternatives: [{ id: other.id }] }],
      });
      // A doctor can write the molecule: every brand, in stock first.
      expect(await check(molecule, '1g')).toMatchObject({
        matches: [{ id: other.id }, { id: wanted.id }],
      });
      expect(await check(brand, '2 g')).toMatchObject({ matches: [] });
      expect(await check(brand.slice(0, -1), '1 g')).toMatchObject({
        matches: [],
      });
    }));
});
