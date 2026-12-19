import { tunisDate } from './tunis-time.js';

/** A period off, first and last day included (dates at midnight UTC). */
export interface DaysOff {
  startsOn: Date;
  endsOn: Date;
}

const day = (date: Date) => date.toISOString().slice(0, 10);

/** Whether this Tunis day (YYYY-MM-DD) is in one of the periods off. */
export function isDayOff(date: string, periods: DaysOff[]): boolean {
  return periods.some(
    (period) => day(period.startsOn) <= date && date <= day(period.endsOn),
  );
}

/** Drops the slots that start on a day off. */
export function withoutDaysOff<T extends { startsAt: Date }>(
  slots: T[],
  periods: DaysOff[],
): T[] {
  if (periods.length === 0) return slots;
  return slots.filter((slot) => !isDayOff(tunisDate(slot.startsAt), periods));
}
