import type { AppointmentStatus } from '../generated/prisma/client.js';
import type { Actor } from './transitions.js';

/**
 * Sent after an appointment is created (status `pending`) or changes status.
 * Whoever changes the appointment doesn't need to know who is listening.
 */
export const APPOINTMENT_STATUS_CHANGED = 'appointment.status_changed';

export interface AppointmentStatusChanged {
  appointmentId: string;
  status: AppointmentStatus;
  /** Who did it. The other person is the one to tell. */
  actor: Actor;
  /** The request was closed because another patient got this time. */
  slotTaken?: boolean;
  doctorUserId: string;
  patientUserId: string;
}
