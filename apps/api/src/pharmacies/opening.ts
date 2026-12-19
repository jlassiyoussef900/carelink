import {
  startOfTunisDay,
  tunisDate,
  tunisWeekday,
} from '../availability/tunis-time.js';

/** Opening hours in minutes after midnight, Tunis time (1440 = midnight at the end of the day). */
export interface Hours {
  weekday: number;
  opensAt: number;
  closesAt: number;
}

export interface Duty {
  startsAt: Date;
  endsAt: Date;
}

/** 450 -> "07:30", 1440 -> "24:00". */
export function toTime(minutes: number): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
}

/** "07:30" -> 450, "24:00" -> 1440. */
export function toMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

/** The weekday (1 = Monday) and the minute of the day in Tunis, at `now`. */
export function tunisClock(now: Date) {
  const dayStart = startOfTunisDay(tunisDate(now));
  return {
    weekday: tunisWeekday(dayStart),
    minute: Math.floor((now.getTime() - dayStart.getTime()) / 60_000),
  };
}

/** A duty counts as "today" when it overlaps the next 24 hours. */
export const DUTY_WINDOW_MS = 24 * 60 * 60 * 1000;

/**
 * Whether the pharmacy is open at `now`, and until when.
 * `hours` may hold every day; `duties` the duties that have not ended.
 */
export function openState(hours: Hours[], duties: Duty[], now: Date) {
  const { weekday, minute } = tunisClock(now);
  const range = hours.find(
    (row) =>
      row.weekday === weekday && row.opensAt <= minute && minute < row.closesAt,
  );
  const current = duties.find(
    (duty) => duty.startsAt <= now && now < duty.endsAt,
  );
  const soon = duties
    .filter(
      (duty) =>
        duty.endsAt > now &&
        duty.startsAt.getTime() < now.getTime() + DUTY_WINDOW_MS,
    )
    .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime())[0];
  return {
    openNow: Boolean(range || current),
    onDutyNow: Boolean(current),
    /** The end of the opening hours that are running now, as "HH:MM". */
    closesAt: range ? closingTime(hours, range) : null,
    /** The duty running now, or the next one in the coming 24 hours. */
    duty: soon ? { startsAt: soon.startsAt, endsAt: soon.endsAt } : null,
  };
}

/**
 * When the running hours end. A night is two ranges, until 24:00 and from 00:00
 * the next day, so a range that ends at midnight goes on into the next day's.
 * Null when the pharmacy never closes.
 */
function closingTime(hours: Hours[], range: Hours): string | null {
  let current = range;
  for (let day = 0; day < 7; day++) {
    if (current.closesAt !== 1440) return toTime(current.closesAt);
    const nextDay = (current.weekday % 7) + 1;
    const next = hours.find(
      (row) => row.weekday === nextDay && row.opensAt === 0,
    );
    if (!next) return toTime(1440);
    current = next;
  }
  return null;
}
