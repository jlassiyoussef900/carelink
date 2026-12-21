import { isDayOff, withoutDaysOff } from './days-off.js';

const period = (from: string, to: string) => ({
  startsOn: new Date(`${from}T00:00:00Z`),
  endsOn: new Date(`${to}T00:00:00Z`),
});

describe('days off', () => {
  it('includes the first and the last day', () => {
    const leave = [period('2030-01-07', '2030-01-09')];
    expect(isDayOff('2030-01-06', leave)).toBe(false);
    expect(isDayOff('2030-01-07', leave)).toBe(true);
    expect(isDayOff('2030-01-09', leave)).toBe(true);
    expect(isDayOff('2030-01-10', leave)).toBe(false);
  });

  it('drops the slots of a day off, in Tunis time', () => {
    const slots = [
      // 23:30 UTC on the 6th is already the 7th in Tunis.
      { startsAt: new Date('2030-01-06T23:30:00Z') },
      { startsAt: new Date('2030-01-06T22:30:00Z') },
      { startsAt: new Date('2030-01-08T08:00:00Z') },
    ];
    expect(withoutDaysOff(slots, [period('2030-01-07', '2030-01-07')])).toEqual(
      [slots[1], slots[2]],
    );
    expect(withoutDaysOff(slots, [])).toBe(slots);
  });
});
