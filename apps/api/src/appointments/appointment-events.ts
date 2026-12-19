import type { AppointmentStatus } from '../generated/prisma/client.js';
import type { Actor } from './transitions.js';

/**
 * Sent after an appointment is created (status `pending`) or changes status.
 * Whoever changes the appointment doesn't need to know who is listening.
 */
export const APPOINTMENT_STATUS_CHANGED = 'appointment.status_changed';

/**
 * `requested`: a patient asks to move (or replaces a request). `done`: the
 * clinic moved it. `accepted`, `refused`, `withdrawn`: what became of a
 * move request.
 */
export type AppointmentMove =
  'requested' | 'done' | 'accepted' | 'refused' | 'withdrawn';

export interface AppointmentStatusChanged {
  appointmentId: string;
  status: AppointmentStatus;
  /** Who did it. The other side is the one to tell. */
  actor: Actor;
  /** The request was closed because another patient got this time. */
  slotTaken?: boolean;
  /** Set when this is about moving an appointment. */
  move?: AppointmentMove;
  /** The status it had before this change, when it changed status. */
  from?: AppointmentStatus;
  doctorUserId: string;
  patientUserId: string;
}
