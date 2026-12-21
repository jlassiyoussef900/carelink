import { z } from 'zod';

const periodSchema = z
  .strictObject({
    /** 1 = Monday ... 7 = Sunday. */
    weekday: z.int().min(1).max(7),
    /** Minutes after midnight in Tunis: 540 = 09:00. */
    startMinute: z.int().min(0).max(1439),
    /** 1440 is midnight at the end of the day. */
    endMinute: z.int().min(1).max(1440),
  })
  .refine((period) => period.endMinute > period.startMinute, {
    error: 'Une plage doit finir après son début',
  });
export type Period = z.infer<typeof periodSchema>;

function overlaps(a: Period, b: Period) {
  return (
    a.weekday === b.weekday &&
    a.startMinute < b.endMinute &&
    b.startMinute < a.endMinute
  );
}

export const saveScheduleSchema = z
  .strictObject({
    /** Length of one appointment. */
    slotMinutes: z.int().min(5).max(240),
    periods: z.array(periodSchema).max(42),
  })
  .refine(
    ({ periods }) =>
      !periods.some((a, i) => periods.slice(i + 1).some((b) => overlaps(a, b))),
    { error: 'Deux plages se chevauchent', path: ['periods'] },
  )
  .refine(
    ({ periods, slotMinutes }) =>
      periods.every((p) => p.endMinute - p.startMinute >= slotMinutes),
    { error: 'Une plage est plus courte qu’un rendez-vous', path: ['periods'] },
  );
export type SaveSchedule = z.infer<typeof saveScheduleSchema>;

export const slotsQuerySchema = z.strictObject({
  /** First day, as YYYY-MM-DD in Tunis. Today when left out. */
  from: z.iso.date().optional(),
  days: z.coerce.number().int().min(1).max(31).default(7),
});
export type SlotsQuery = z.infer<typeof slotsQuerySchema>;
