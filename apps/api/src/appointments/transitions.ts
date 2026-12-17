import type { AppointmentStatus } from '../generated/prisma/client.js';
import { tunisDate } from '../availability/tunis-time.js';

/** Who is acting, seen from the appointment. */
export type Actor = 'patient' | 'doctor' | 'secretary';

/** The secretary runs the front desk; the consultation itself is the doctor's. */
const staff: Actor[] = ['doctor', 'secretary'];
const anyone: Actor[] = ['patient', ...staff];

interface Transition {
  from: AppointmentStatus;
  to: AppointmentStatus;
  by: Actor[];
  /** Extra condition on the time. `otherwise` tells the user why it failed. */
  when?: { check(startsAt: Date, now: Date): boolean; otherwise: string };
}

const beforeStart = {
  check: (startsAt: Date, now: Date) => now < startsAt,
  otherwise: 'This appointment has already started',
};
const afterStart = {
  check: (startsAt: Date, now: Date) => now >= startsAt,
  otherwise: 'This appointment has not started yet',
};
const sameDay = {
  check: (startsAt: Date, now: Date) => tunisDate(startsAt) === tunisDate(now),
  otherwise: 'Check-in is only possible on the day of the appointment',
};

/**
 * The state machine of an appointment: anything not listed here is refused.
 * `completed`, `cancelled`, `no_show` and `rescheduled` are final.
 */
const transitions: Transition[] = [
  { from: 'pending', to: 'confirmed', by: staff, when: beforeStart },
  // No time limit: an old request that nobody answered can still be closed.
  { from: 'pending', to: 'cancelled', by: anyone },
  {
    from: 'confirmed',
    to: 'cancelled',
    by: anyone,
    when: beforeStart,
  },
  { from: 'confirmed', to: 'checked_in', by: staff, when: sameDay },
  { from: 'confirmed', to: 'no_show', by: staff, when: afterStart },
  { from: 'checked_in', to: 'in_progress', by: ['doctor'] },
  { from: 'in_progress', to: 'completed', by: ['doctor'] },
];

export type TransitionResult =
  | { allowed: true }
  | { allowed: false; reason: 'role' | 'state'; message: string };

export function checkTransition(
  appointment: { status: AppointmentStatus; startsAt: Date },
  to: AppointmentStatus,
  actor: Actor,
  now: Date,
): TransitionResult {
  const { status: from, startsAt } = appointment;
  const transition = transitions.find((t) => t.from === from && t.to === to);
  if (!transition) {
    const message = `An appointment can't go from ${from} to ${to}`;
    return { allowed: false, reason: 'state', message };
  }
  if (!transition.by.includes(actor)) {
    const message = `A ${actor} can't do this`;
    return { allowed: false, reason: 'role', message };
  }
  if (transition.when && !transition.when.check(startsAt, now)) {
    const message = transition.when.otherwise;
    return { allowed: false, reason: 'state', message };
  }
  return { allowed: true };
}

/** What this person can do now, so that a page only shows those buttons. */
export function nextStatuses(
  appointment: { status: AppointmentStatus; startsAt: Date },
  actor: Actor,
  now: Date,
): AppointmentStatus[] {
  return transitions
    .filter((t) => t.from === appointment.status)
    .map((t) => t.to)
    .filter((to) => checkTransition(appointment, to, actor, now).allowed);
}
