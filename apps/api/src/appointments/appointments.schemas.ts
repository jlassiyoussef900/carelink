import { z } from 'zod';

export const appointmentIdSchema = z.uuid();

export const doctorIdSchema = z.uuid();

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

export const dashboardQuerySchema = z.strictObject({
  /** The day to show, as YYYY-MM-DD in Tunis. Today when left out. */
  date: z.iso.date().optional(),
});
export type DashboardQuery = z.infer<typeof dashboardQuerySchema>;

/** The patient's list takes no parameter; an unknown one is refused. */
export const patientAppointmentsQuerySchema = z.strictObject({});
export type PatientAppointmentsQuery = z.infer<
  typeof patientAppointmentsQuerySchema
>;
