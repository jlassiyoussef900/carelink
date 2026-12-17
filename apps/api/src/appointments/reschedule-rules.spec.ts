import type { AppointmentStatus } from '../generated/prisma/client.js';
import { canReschedule, rescheduleProblem } from './transitions.js';

const now = new Date('2026-12-18T09:00:00Z');
const later = new Date('2026-12-19T09:00:00Z');
const earlier = new Date('2026-12-18T08:00:00Z');
const plain = { isMoveRequest: false, hasWaitingMove: false };
const at = (status: AppointmentStatus, startsAt = later, extra = {}) => ({
  status,
  startsAt,
  ...plain,
  ...extra,
});

describe('canReschedule', () => {
  it('lets the patient move a request or a confirmed appointment', () => {
    expect(canReschedule(at('pending'), 'patient', now)).toBe(true);
    expect(canReschedule(at('confirmed'), 'patient', now)).toBe(true);
  });

  it('lets the clinic move only confirmed appointments', () => {
    for (const actor of ['doctor', 'secretary'] as const) {
      expect(canReschedule(at('confirmed'), actor, now)).toBe(true);
      expect(rescheduleProblem(at('pending'), actor, now)?.reason).toBe('role');
    }
  });

  it.each([
    'checked_in',
    'in_progress',
    'completed',
    'cancelled',
    'no_show',
    'rescheduled',
  ] as const)('never moves a %s appointment', (status) => {
    for (const actor of ['patient', 'doctor', 'secretary'] as const) {
      expect(rescheduleProblem(at(status), actor, now)?.reason).toBe('state');
    }
  });

  it('refuses once the appointment has started', () => {
    expect(canReschedule(at('confirmed', now), 'patient', now)).toBe(false);
    expect(canReschedule(at('confirmed', earlier), 'doctor', now)).toBe(false);
  });

  it('allows one waiting move at a time', () => {
    const waiting = at('confirmed', later, { hasWaitingMove: true });
    expect(canReschedule(waiting, 'patient', now)).toBe(false);
    expect(canReschedule(waiting, 'doctor', now)).toBe(false);
    const request = at('pending', later, { isMoveRequest: true });
    expect(canReschedule(request, 'patient', now)).toBe(false);
  });
});
