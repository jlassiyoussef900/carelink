import { z } from 'zod';

export const appointmentIdSchema = z.uuid();

export const changeStatusSchema = z.strictObject({
  // `pending` and `rescheduled` are set by booking, never by hand.
  status: z.enum([
    'confirmed',
    'cancelled',
    'checked_in',
    'in_progress',
    'completed',
    'no_show',
  ]),
});
export type ChangeStatus = z.infer<typeof changeStatusSchema>;
