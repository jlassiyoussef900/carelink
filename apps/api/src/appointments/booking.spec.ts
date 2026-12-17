import { ACTIVE_STATUSES, bookSchema, findSlot } from './booking.js';

const doctorId = '01a27b13-0000-7000-8000-000000000000';
const at = (iso: string) => new Date(iso);

describe('bookSchema', () => {
  it('accepts a doctor and a start time, and turns the time into a Date', () => {
    const result = bookSchema.parse({ doctorId, startsAt: '2030-01-07T08:00:00.000Z' });
    expect(result).toEqual({ doctorId, startsAt: at('2030-01-07T08:00:00.000Z') });
  });

  it('accepts a time with an offset', () => {
    const { startsAt } = bookSchema.parse({ doctorId, startsAt: '2030-01-07T09:00:00+01:00' });
    expect(startsAt).toEqual(at('2030-01-07T08:00:00Z'));
  });

  it.each([
    ['a doctor id that is not a UUID', { doctorId: '12', startsAt: '2030-01-07T08:00:00Z' }],
    ['a time without an offset', { doctorId, startsAt: '2030-01-07T08:00:00' }],
    ['a time that is not a date', { doctorId, startsAt: 'tomorrow' }],
    ['a missing time', { doctorId }],
    ['an extra field', { doctorId, startsAt: '2030-01-07T08:00:00Z', endsAt: '2030-01-07T09:00:00Z' }],
  ])('refuses %s', (_, body) => {
    expect(bookSchema.safeParse(body).success).toBe(false);
  });
});

describe('findSlot', () => {
  const slots = [
    { startsAt: at('2030-01-07T08:00:00Z'), endsAt: at('2030-01-07T08:30:00Z') },
    { startsAt: at('2030-01-07T08:30:00Z'), endsAt: at('2030-01-07T09:00:00Z') },
  ];

  it('finds the slot that starts at that exact time', () => {
    expect(findSlot(slots, at('2030-01-07T08:30:00Z'))).toBe(slots[1]);
  });

  it('finds nothing for a time inside a slot or outside the list', () => {
    expect(findSlot(slots, at('2030-01-07T08:10:00Z'))).toBeUndefined();
    expect(findSlot(slots, at('2030-01-07T12:00:00Z'))).toBeUndefined();
  });
});

describe('ACTIVE_STATUSES', () => {
  it('are the statuses that still hold the patient’s time', () => {
    expect([...ACTIVE_STATUSES].sort()).toEqual(
      ['checked_in', 'confirmed', 'in_progress', 'pending'],
    );
  });
});
