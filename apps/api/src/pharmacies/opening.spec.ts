import { openState, toMinutes, toTime, tunisClock } from './opening.js';

// Monday 7 January 2030, 10:15 in Tunis (09:15 UTC).
const now = new Date('2030-01-07T09:15:00Z');
const hour = 60 * 60 * 1000;
const at = (ms: number) => new Date(now.getTime() + ms);

describe('pharmacy opening hours', () => {
  it('converts times', () => {
    expect(toMinutes('07:30')).toBe(450);
    expect(toTime(450)).toBe('07:30');
    expect(toTime(1440)).toBe('24:00');
  });

  it('reads the Tunis clock', () => {
    expect(tunisClock(now)).toEqual({ weekday: 1, minute: 10 * 60 + 15 });
    // 23:30 UTC on Monday is already Tuesday 00:30 in Tunis.
    expect(tunisClock(new Date('2030-01-07T23:30:00Z'))).toEqual({
      weekday: 2,
      minute: 30,
    });
  });

  it('is open inside the hours of today only', () => {
    const hours = [
      { weekday: 1, opensAt: 480, closesAt: 616 },
      { weekday: 2, opensAt: 0, closesAt: 1440 },
    ];
    expect(openState(hours, [], now)).toMatchObject({
      openNow: true,
      closesAt: '10:16',
    });
    expect(openState(hours, [], at(1000)).openNow).toBe(true);
    // The closing minute itself is closed.
    expect(openState(hours, [], at(60_000)).openNow).toBe(false);
    expect(openState([{ ...hours[0], weekday: 3 }], [], now).openNow).toBe(
      false,
    );
  });

  it('follows a night past midnight to its real closing time', () => {
    // Monday 20:00 to Tuesday 08:00, saved as two ranges.
    const night = [
      { weekday: 1, opensAt: 1200, closesAt: 1440 },
      { weekday: 2, opensAt: 0, closesAt: 480 },
    ];
    const mondayEvening = new Date('2030-01-07T21:00:00Z'); // 22:00 in Tunis
    expect(openState(night, [], mondayEvening).closesAt).toBe('08:00');
    // Without the next morning, it really closes at midnight.
    expect(openState(night.slice(0, 1), [], mondayEvening).closesAt).toBe(
      '24:00',
    );
    // Open all day, every day: it never closes.
    const always = [1, 2, 3, 4, 5, 6, 7].map((weekday) => ({
      weekday,
      opensAt: 0,
      closesAt: 1440,
    }));
    expect(openState(always, [], mondayEvening)).toMatchObject({
      openNow: true,
      closesAt: null,
    });
  });

  it('is open on duty, and shows the duty of the coming 24 hours', () => {
    const tonight = { startsAt: at(10 * hour), endsAt: at(22 * hour) };
    expect(openState([], [tonight], now)).toEqual({
      openNow: false,
      onDutyNow: false,
      closesAt: null,
      duty: tonight,
    });
    const running = { startsAt: at(-hour), endsAt: at(hour) };
    expect(openState([], [tonight, running], now)).toMatchObject({
      openNow: true,
      onDutyNow: true,
      duty: running,
    });
    const later = { startsAt: at(25 * hour), endsAt: at(30 * hour) };
    expect(openState([], [later], now).duty).toBeNull();
  });
});
