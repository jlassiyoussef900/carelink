import { z } from 'zod';
import type { AppointmentStatus } from '../generated/prisma/client.js';
import type { Slot } from '../availability/free-slots.js';

/** What a patient sends to request an appointment. The end comes from the slot. */
export const bookSchema = z.strictObject({
  doctorId: z.uuid(),
  startsAt: z.iso
    .datetime({ offset: true })
    .transform((text) => new Date(text)),
});
export type BookAppointment = z.infer<typeof bookSchema>;

/** Moving an appointment: the new start, a free slot of the same doctor. */
export const rescheduleSchema = bookSchema.pick({ startsAt: true });
export type Reschedule = z.infer<typeof rescheduleSchema>;

/**
 * A patient with an appointment in one of these statuses is busy at that time,
 * with any doctor. Cancelled, no-show, rescheduled and completed ones don't count.
 */
export const ACTIVE_STATUSES = [
  'pending',
  'confirmed',
  'checked_in',
  'in_progress',
] as const satisfies readonly AppointmentStatus[];

/** The free slot that starts at exactly this moment, if there is one. */
export function findSlot(slots: Slot[], startsAt: Date): Slot | undefined {
  return slots.find((slot) => slot.startsAt.getTime() === startsAt.getTime());
}
