import { freeSlots } from './free-slots.js';

// 2030-01-07 is a Monday. Tunis is UTC+1, so 09:00 there is 08:00 UTC.
const monday = '2030-01-07';
const morning = {
  weekday: 1,
  startMinute: 9 * 60,
  endMinute: 10 * 60 + 30,
  slotMinutes: 30,
};
const base = {
  periods: [morning],
  booked: [],
  from: monday,
  days: 1,
  now: new Date('2030-01-01T00:00:00Z'),
};
const starts = (input: Parameters<typeof freeSlots>[0]) =>
  freeSlots(input).map((slot) => slot.startsAt.toISOString().slice(0, 16));
const booking = (start: string, end: string) => ({
  startsAt: new Date(`${monday}T${start}:00Z`),
  endsAt: new Date(`${monday}T${end}:00Z`),
});

describe('freeSlots', () => {
  it('cuts a period into slots, in Tunis time', () => {
    expect(starts(base)).toEqual([
      '2030-01-07T08:00',
      '2030-01-07T08:30',
      '2030-01-07T09:00',
    ]);
  });

  it('leaves out time that is too short for a whole slot', () => {
    const periods = [{ ...morning, slotMinutes: 40 }];
    expect(starts({ ...base, periods })).toHaveLength(2);
  });

  it('only uses the matching weekday', () => {
    const sunday = { ...morning, weekday: 7 };
    expect(starts({ ...base, periods: [sunday] })).toEqual([]);
    expect(starts({ ...base, periods: [sunday], days: 7 })[0]).toBe(
      '2030-01-13T08:00',
    );
  });

  it('leaves out a booked slot but keeps the ones right next to it', () => {
    const booked = [booking('08:30', '09:00')];
    expect(starts({ ...base, booked })).toEqual([
      '2030-01-07T08:00',
      '2030-01-07T09:00',
    ]);
  });

  it('leaves out every slot that a longer appointment touches', () => {
    const booked = [booking('08:15', '08:45')];
    expect(starts({ ...base, booked })).toEqual(['2030-01-07T09:00']);
  });

  it('leaves out slots that have already started', () => {
    const now = new Date(`${monday}T08:30:00Z`);
    expect(starts({ ...base, now })).toEqual(['2030-01-07T09:00']);
  });

  it('goes up to midnight', () => {
    const evening = { ...morning, startMinute: 23 * 60, endMinute: 24 * 60 };
    expect(starts({ ...base, periods: [evening] })).toEqual([
      '2030-01-07T22:00',
      '2030-01-07T22:30',
    ]);
  });

  it('puts slots in time order', () => {
    const early = { ...morning, startMinute: 7 * 60, endMinute: 7 * 60 + 30 };
    expect(starts({ ...base, periods: [morning, early] })[0]).toBe(
      '2030-01-07T06:00',
    );
  });
});
