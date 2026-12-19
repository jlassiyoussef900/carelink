import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';

type Item = {
  id: string;
  firstName: string;
  lastName: string;
  specialty: { name: string };
  city: { name: string };
};
type Result = { items: Item[]; total: number; page: number; pageSize: number };

/** Read-only: these tests use the seed data and change nothing. */
describe.skipIf(!process.env.DATABASE_URL)('GET /doctors (search)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = module.createNestApplication();
    await app.init();
  });
  afterAll(() => app.close());

  async function search(query: Record<string, string>): Promise<Result> {
    const res = await request(app.getHttpServer())
      .get('/doctors')
      .query(query)
      .expect(200);
    return res.body as Result;
  }

  async function idOf(path: '/specialties' | '/cities', name: string) {
    const res = await request(app.getHttpServer()).get(path).expect(200);
    const found = (res.body as { id: number; name: string }[]).find(
      (row) => row.name === name,
    );
    if (!found) throw new Error(`${name} is missing from the seed data`);
    return String(found.id);
  }

  const firstNames = (result: Result) => result.items.map((d) => d.firstName);

  it('lists verified doctors by last name, never pending ones', async () => {
    const result = await search({});
    expect(result).toMatchObject({ page: 1, pageSize: 20 });
    expect(firstNames(result)).not.toContain('Rania');
    const seed = ['Nizar', 'Karim', 'Leila', 'Amira']; // Chaabane, Gharbi, Mansouri, Trabelsi
    expect(firstNames(result).filter((name) => seed.includes(name))).toEqual(
      seed,
    );
  });

  it('never returns private fields', async () => {
    const [doctor] = (await search({})).items;
    expect(doctor).toBeDefined();
    for (const field of [
      'licenseNumber',
      'verificationStatus',
      'email',
      'phone',
      'userId',
    ]) {
      expect(doctor).not.toHaveProperty(field);
    }
  });

  it('finds a doctor by part of the name, in any case', async () => {
    for (const q of ['amira', 'AMIRA trab']) {
      const result = await search({ q });
      expect(firstNames(result)).toContain('Amira');
      // Other seed doctors don't match (other Amiras may be added later).
      expect(firstNames(result)).not.toContain('Karim');
    }
  });

  it('needs every word to match', async () => {
    expect((await search({ q: 'amira gharbi' })).total).toBe(0);
  });

  it('treats % and _ as normal characters', async () => {
    expect((await search({ q: '%' })).total).toBe(0);
    expect((await search({ q: 'Am_ra' })).total).toBe(0);
  });

  it('filters by specialty', async () => {
    const result = await search({
      specialtyId: await idOf('/specialties', 'Cardiologie'),
    });
    expect(firstNames(result)).toContain('Karim');
    expect(result.items.every((d) => d.specialty.name === 'Cardiologie')).toBe(
      true,
    );
  });

  it('filters by city', async () => {
    const result = await search({ cityId: await idOf('/cities', 'Sfax') });
    expect(firstNames(result)).toContain('Nizar');
    expect(result.items.every((d) => d.city.name === 'Sfax')).toBe(true);
  });

  it('gives no results for a specialty that does not exist', async () => {
    expect((await search({ specialtyId: '999999' })).total).toBe(0);
  });

  it('treats empty form fields as no filter', async () => {
    const all = await search({});
    const empty = await search({
      q: '',
      specialtyId: '',
      cityId: '',
      page: '',
    });
    expect(empty.total).toBe(all.total);
  });

  it('gives an empty page after the last one', async () => {
    const result = await search({ page: '999' });
    expect(result.items).toEqual([]);
    expect(result.page).toBe(999);
  });

  it.each([
    { page: '0' },
    { cityId: 'abc' },
    { order: 'name' },
    { sort: 'price' },
    { language: 'xx' },
    { within: '2' },
    { q: 'a b c d e f' },
    { cityId: '99999999999' },
    { page: '1001' },
    { q: 'a\u0000b' },
  ])('refuses %o with 400', async (query) => {
    await request(app.getHttpServer()).get('/doctors').query(query).expect(400);
  });
});
