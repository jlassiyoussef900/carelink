import type { Period } from './availability.schemas.js';
import { startOfTunisDay, tunisWeekday } from './tunis-time.js';

export interface Slot {
  startsAt: Date;
  endsAt: Date;
}

/**
 * Cuts the weekly periods into slots for each day, then leaves out the ones
 * that have already started or that touch a booked appointment.
 */
export function freeSlots(input: {
  periods: (Period & { slotMinutes: number })[];
  booked: Slot[];
  /** First day, YYYY-MM-DD in Tunis. */
  from: string;
  days: number;
  now: Date;
}): Slot[] {
  const { booked, now } = input;
  const periods = input.periods.toSorted(
    (a, b) => a.startMinute - b.startMinute,
  );
  const slots: Slot[] = [];

  for (let day = 0; day < input.days; day++) {
    const dayStart = startOfTunisDay(input.from, day);
    const weekday = tunisWeekday(dayStart);
    const at = (minute: number) =>
      new Date(dayStart.getTime() + minute * 60_000);

    for (const period of periods.filter((p) => p.weekday === weekday)) {
      const { slotMinutes, endMinute } = period;
      for (
        let minute = period.startMinute;
        minute + slotMinutes <= endMinute;
        minute += slotMinutes
      ) {
        const slot = { startsAt: at(minute), endsAt: at(minute + slotMinutes) };
        const taken = booked.some(
          (b) => b.startsAt < slot.endsAt && slot.startsAt < b.endsAt,
        );
        if (slot.startsAt > now && !taken) slots.push(slot);
      }
    }
  }
  return slots;
}
