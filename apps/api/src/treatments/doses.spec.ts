import {
  daysLeft,
  dosesOfDay,
  isDose,
  isFinished,
  isRunningOut,
  toMinutes,
  toTime,
  type Schedule,
} from './doses.js';

const schedule = (other: Partial<Schedule> = {}): Schedule => ({
  times: [480, 1200],
  startDate: new Date('2030-01-07'),
  endDate: null,
  stoppedAt: null,
  unitsLeft: null,
  unitsPerDose: 1,
  ...other,
});

describe('treatment doses', () => {
  it('converts times', () => {
    expect(toMinutes('08:30')).toBe(510);
    expect(toTime(510)).toBe('08:30');
    expect(toTime(0)).toBe('00:00');
    expect(toTime(1439)).toBe('23:59');
  });

  it('places the doses in Tunis time', () => {
    expect(dosesOfDay(schedule(), '2030-01-08')).toEqual([
      new Date('2030-01-08T07:00:00Z'),
      new Date('2030-01-08T19:00:00Z'),
    ]);
  });

  it('has no doses before the start, after the end, or after a stop', () => {
    const s = schedule({
      endDate: new Date('2030-01-10'),
      stoppedAt: new Date('2030-01-09T10:00:00Z'),
    });
    expect(dosesOfDay(s, '2030-01-06')).toEqual([]);
    expect(dosesOfDay(s, '2030-01-07')).toHaveLength(2);
    // Stopped during the 9th: that day still counts.
    expect(dosesOfDay(s, '2030-01-09')).toHaveLength(2);
    expect(dosesOfDay(s, '2030-01-10')).toEqual([]);
  });

  it('knows a real dose from another moment', () => {
    expect(isDose(schedule(), new Date('2030-01-08T07:00:00Z'))).toBe(true);
    expect(isDose(schedule(), new Date('2030-01-08T07:01:00Z'))).toBe(false);
    expect(isDose(schedule(), new Date('2030-01-06T07:00:00Z'))).toBe(false);
  });

  it('counts the days left', () => {
    expect(daysLeft(schedule())).toBeNull();
    expect(daysLeft(schedule({ unitsLeft: 9 }))).toBe(4);
    expect(daysLeft(schedule({ unitsLeft: 9, unitsPerDose: 2 }))).toBe(2);
  });

  it('warns only when the medicine runs out before the treatment ends', () => {
    const now = new Date('2030-01-08T09:00:00Z');
    expect(isRunningOut(schedule({ unitsLeft: 12 }), now)).toBe(false);
    expect(isRunningOut(schedule({ unitsLeft: 10 }), now)).toBe(true);
    // 5 days left, and only 3 days of treatment left: no refill needed.
    const ends = new Date('2030-01-11');
    expect(isRunningOut(schedule({ unitsLeft: 10, endDate: ends }), now)).toBe(
      false,
    );
    expect(isRunningOut(schedule({ unitsLeft: 2, endDate: ends }), now)).toBe(
      true,
    );
    expect(isRunningOut(schedule({ unitsLeft: 2, stoppedAt: now }), now)).toBe(
      false,
    );
  });

  it('knows when a treatment is finished', () => {
    const now = new Date('2030-01-08T09:00:00Z');
    expect(isFinished(schedule(), now)).toBe(false);
    expect(isFinished(schedule({ endDate: new Date('2030-01-08') }), now)).toBe(
      false,
    );
    expect(isFinished(schedule({ endDate: new Date('2030-01-07') }), now)).toBe(
      true,
    );
    expect(isFinished(schedule({ stoppedAt: now }), now)).toBe(true);
  });
});
