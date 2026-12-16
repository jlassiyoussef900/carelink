const DAY_MS = 24 * 60 * 60 * 1000;
/** Tunisia is UTC+1 all year, without daylight saving. */
const TUNIS_OFFSET_MS = 60 * 60 * 1000;

/** The date in Tunis at this moment, as YYYY-MM-DD. */
export function tunisDate(now: Date): string {
  return new Date(now.getTime() + TUNIS_OFFSET_MS).toISOString().slice(0, 10);
}

/** The moment a day starts in Tunis, `addDays` days after `date`. */
export function startOfTunisDay(date: string, addDays = 0): Date {
  return new Date(Date.parse(date) + addDays * DAY_MS - TUNIS_OFFSET_MS);
}

/** 1 = Monday ... 7 = Sunday, for the start of a Tunis day. */
export function tunisWeekday(dayStart: Date): number {
  const day = new Date(dayStart.getTime() + TUNIS_OFFSET_MS).getUTCDay();
  return day === 0 ? 7 : day;
}
