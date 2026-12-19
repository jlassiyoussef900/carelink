import { caregiverSchema, childSchema, isMinor } from './family.schemas.js';

const child = {
  firstName: 'Lina',
  lastName: 'Test',
  dateOfBirth: '2018-05-04',
  relationship: 'parent',
  guardianConfirmed: true,
};
const can = { appointments: true, treatments: false, record: false };

describe('isMinor', () => {
  it.each([
    ['2008-12-20', true], // 18 tomorrow
    ['2008-12-19', false], // 18 today
    ['2026-12-19', true], // born today
    ['2026-12-20', false], // in the future
  ])('%s on 2026-12-19: %s', (dateOfBirth, expected) => {
    expect(isMinor(dateOfBirth, '2026-12-19')).toBe(expected);
  });
});

describe('family bodies', () => {
  it('accepts a child, but not without the confirmation or an adult', () => {
    const ok = (body: object) => childSchema.safeParse(body).success;
    expect(ok(child)).toBe(true);
    expect(ok({ ...child, guardianConfirmed: false })).toBe(false);
    expect(ok({ ...child, dateOfBirth: '1990-01-01' })).toBe(false);
  });

  it('needs at least one switch', () => {
    const body = { email: ' Sami@Test.invalid ', relationship: 'child', can };
    expect(caregiverSchema.parse(body).email).toBe('sami@test.invalid');
    const nothing = { ...body, can: { ...can, appointments: false } };
    expect(caregiverSchema.safeParse(nothing).success).toBe(false);
  });
});
