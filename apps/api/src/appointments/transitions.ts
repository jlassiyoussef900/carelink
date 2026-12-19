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
  otherwise: 'Ce rendez-vous a déjà commencé',
};
const afterStart = {
  check: (startsAt: Date, now: Date) => now >= startsAt,
  otherwise: 'Ce rendez-vous n’a pas encore commencé',
};
const sameDay = {
  check: (startsAt: Date, now: Date) => tunisDate(startsAt) === tunisDate(now),
  otherwise: 'L’arrivée s’enregistre seulement le jour du rendez-vous',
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

/** The words the pages use for each status. */
const statusText: Record<AppointmentStatus, string> = {
  pending: 'en attente',
  confirmed: 'confirmé',
  checked_in: 'arrivé',
  in_progress: 'en consultation',
  completed: 'terminé',
  cancelled: 'annulé',
  no_show: 'absent',
  rescheduled: 'déplacé',
};
const actorText: Record<Actor, string> = {
  patient: 'Un patient',
  doctor: 'Un médecin',
  secretary: 'Un secrétaire',
};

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
    const message = `Un rendez-vous « ${statusText[from]} » ne peut pas passer à « ${statusText[to]} »`;
    return { allowed: false, reason: 'state', message };
  }
  if (!transition.by.includes(actor)) {
    const message = `${actorText[actor]} ne peut pas faire cela`;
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

/** What decides whether an appointment can be moved, besides who asks. */
export interface Movable {
  status: AppointmentStatus;
  startsAt: Date;
  /** This is a move request: it points to a confirmed appointment it would replace. */
  isMoveRequest: boolean;
  /** A move request for this appointment is waiting for an answer. */
  hasWaitingMove: boolean;
}

/**
 * Why this person can't move this appointment now, or undefined if they can.
 * A patient moves a request or a confirmed appointment; the clinic only moves
 * confirmed ones (a request is answered, not moved).
 */
export function rescheduleProblem(
  appointment: Movable,
  actor: Actor,
  now: Date,
): { reason: 'role' | 'state'; message: string } | undefined {
  const { status, startsAt, isMoveRequest, hasWaitingMove } = appointment;
  const movable: AppointmentStatus[] =
    actor === 'patient' ? ['pending', 'confirmed'] : ['confirmed'];
  if (!movable.includes(status)) {
    return actor !== 'patient' && status === 'pending'
      ? { reason: 'role', message: 'Seul le patient peut déplacer une demande' }
      : {
          reason: 'state',
          message: 'Ce rendez-vous ne peut plus être déplacé',
        };
  }
  if (now >= startsAt) {
    return { reason: 'state', message: 'Ce rendez-vous a déjà commencé' };
  }
  if (hasWaitingMove) {
    return {
      reason: 'state',
      message: 'Un déplacement est déjà demandé pour ce rendez-vous',
    };
  }
  if (isMoveRequest) {
    return {
      reason: 'state',
      message:
        'Cette demande de déplacement attend une réponse : annulez-la pour en faire une autre',
    };
  }
  return undefined;
}

export function canReschedule(
  appointment: Movable,
  actor: Actor,
  now: Date,
): boolean {
  return rescheduleProblem(appointment, actor, now) === undefined;
}
