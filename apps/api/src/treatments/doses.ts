import { startOfTunisDay, tunisDate } from '../availability/tunis-time.js';

const MINUTE_MS = 60 * 1000;
const DAY_MS = 24 * 60 * MINUTE_MS;
/** Below this many days of medicine left, the patient is told to refill. */
export const REFILL_DAYS = 5;

/** What these rules need to know about a treatment. */
export interface Schedule {
  times: number[];
  startDate: Date;
  endDate: Date | null;
  stoppedAt: Date | null;
  unitsLeft: number | null;
  unitsPerDose: number;
}

/** A `@db.Date` value as YYYY-MM-DD. Prisma gives it at midnight UTC. */
export const dateOnly = (date: Date) => date.toISOString().slice(0, 10);

/** "08:30" ↔ 510 minutes after midnight. */
export const toMinutes = (time: string) =>
  Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
export const toTime = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;

/** Taken on this Tunis day: started, not ended, not stopped before the day. */
export function isOnDay(schedule: Schedule, day: string): boolean {
  if (day < dateOnly(schedule.startDate)) return false;
  if (schedule.endDate && day > dateOnly(schedule.endDate)) return false;
  if (schedule.stoppedAt && day > tunisDate(schedule.stoppedAt)) return false;
  return true;
}

/** The moments of the doses of one Tunis day, in order. Empty on other days. */
export function dosesOfDay(schedule: Schedule, day: string): Date[] {
  if (!isOnDay(schedule, day)) return [];
  const dayStart = startOfTunisDay(day).getTime();
  return schedule.times.map(
    (minutes) => new Date(dayStart + minutes * MINUTE_MS),
  );
}

/** Whether `moment` is one of the treatment's doses. */
export function isDose(schedule: Schedule, moment: Date): boolean {
  return dosesOfDay(schedule, tunisDate(moment)).some(
    (dose) => dose.getTime() === moment.getTime(),
  );
}

/** Whole days of medicine left, or null when the patient doesn't count. */
export function daysLeft({ unitsLeft, unitsPerDose, times }: Schedule) {
  if (unitsLeft === null) return null;
  return Math.floor(unitsLeft / (unitsPerDose * times.length));
}

/**
 * True when the medicine runs out within REFILL_DAYS, while the treatment is
 * still going. A treatment that ends first needs no refill.
 */
export function isRunningOut(schedule: Schedule, now: Date): boolean {
  const days = daysLeft(schedule);
  if (days === null || days > REFILL_DAYS || schedule.stoppedAt) return false;
  if (!schedule.endDate) return true;
  const runsOutOn = new Date(Date.parse(tunisDate(now)) + days * DAY_MS);
  return dateOnly(runsOutOn) < dateOnly(schedule.endDate);
}

/** Finished: stopped, or past its last day. */
export function isFinished(schedule: Schedule, now: Date): boolean {
  if (schedule.stoppedAt) return true;
  return !!schedule.endDate && tunisDate(now) > dateOnly(schedule.endDate);
}
