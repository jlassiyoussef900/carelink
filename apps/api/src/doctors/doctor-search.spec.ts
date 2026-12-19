import {
  buildSearchWhere,
  escapeLike,
  searchDoctorsSchema,
} from './doctor-search.js';

describe('searchDoctorsSchema', () => {
  const parse = (input: Record<string, unknown>) =>
    searchDoctorsSchema.safeParse(input);

  it('accepts no filters and starts at page 1', () => {
    expect(parse({}).data).toEqual({ q: [], page: 1 });
  });

  it('treats empty form fields as "no filter"', () => {
    expect(
      parse({ q: '', specialtyId: '', cityId: '', page: '' }).data,
    ).toEqual({ q: [], page: 1 });
  });

  it('splits the name into words and converts the numbers', () => {
    expect(
      parse({ q: '  Amira   Trab ', specialtyId: '2', cityId: '7', page: '3' })
        .data,
    ).toEqual({ q: ['Amira', 'Trab'], specialtyId: 2, cityId: 7, page: 3 });
  });

  it('reads the language, the type, the days and the order', () => {
    const filters = {
      language: 'it',
      consultationType: 'home',
      sort: 'nextSlot',
    };
    expect(parse({ ...filters, within: '3' }).data).toEqual({
      q: [],
      page: 1,
      ...filters,
      within: 3,
    });
    const empty = { language: '', consultationType: '', within: '', sort: '' };
    expect(parse(empty).data).toEqual({ q: [], page: 1 });
  });

  it('accepts the limits', () => {
    expect(parse({ q: 'a b c d e' }).data?.q).toHaveLength(5);
    expect(parse({ q: '   ' }).data?.q).toEqual([]);
    expect(parse({ cityId: '2147483647', page: '1000' }).data).toEqual({
      q: [],
      cityId: 2147483647,
      page: 1000,
    });
    expect(parse({ q: 'a\tb\nc' }).data?.q).toEqual(['a', 'b', 'c']);
  });

  it.each([
    ['page=0', { page: '0' }],
    ['a negative city', { cityId: '-1' }],
    ['a city that is not a number', { cityId: 'abc' }],
    ['a decimal specialty', { specialtyId: '1.5' }],
    ['more than 5 words', { q: 'a b c d e f' }],
    ['more than 100 characters', { q: 'a'.repeat(101) }],
    ['an unknown parameter', { order: 'name' }],
    ['an unknown order', { sort: 'price' }],
    ['an unknown language', { language: 'xx' }],
    ['an unknown consultation type', { consultationType: 'video' }],
    ['another number of days', { within: '2' }],
    ['1e2 as a specialty', { specialtyId: '1e2' }],
    ['0x10 as a city', { cityId: '0x10' }],
    ['spaces around the page', { page: ' 5 ' }],
    ['a city above the integer limit', { cityId: '2147483648' }],
    ['a page above 1000', { page: '1001' }],
    ['a NUL character in the name', { q: 'a\u0000b' }],
    ['a repeated parameter', { cityId: ['1', '2'] }],
  ])('refuses %s', (_, input) => {
    expect(parse(input).success).toBe(false);
  });
});

describe('escapeLike', () => {
  it('makes %, _ and \\ match literally', () => {
    expect(escapeLike('50%_a\\b')).toBe('50\\%\\_a\\\\b');
  });
});

describe('buildSearchWhere', () => {
  it('always keeps only verified doctors with an active account', () => {
    expect(buildSearchWhere({ q: [] })).toEqual({
      verificationStatus: 'verified',
      user: { status: 'active' },
      AND: [],
    });
  });

  it('needs every word in the first or the last name', () => {
    const where = buildSearchWhere({ q: ['amira', '50%'] });
    const nameIs = (word: string) => ({
      user: {
        OR: [
          { firstName: { contains: word, mode: 'insensitive' } },
          { lastName: { contains: word, mode: 'insensitive' } },
        ],
      },
    });
    expect(where.AND).toEqual([nameIs('amira'), nameIs('50\\%')]);
  });

  it('adds the specialty and the city only when given', () => {
    expect(
      buildSearchWhere({ q: [], specialtyId: 2, cityId: 7 }),
    ).toMatchObject({ specialtyId: 2, cityId: 7 });
    const where = buildSearchWhere({ q: [] });
    expect(where).not.toHaveProperty('languages');
    expect(where).not.toHaveProperty('consultationTypes');
    expect(where).not.toHaveProperty('specialtyId');
    expect(where).not.toHaveProperty('cityId');
  });
});
