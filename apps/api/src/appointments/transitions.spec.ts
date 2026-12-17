import { AppointmentStatus } from '../generated/prisma/client.js';
import { type Actor, checkTransition, nextStatuses } from './transitions.js';

const startsAt = new Date('2030-01-07T08:00:00Z'); // 09:00 in Tunis
const dayBefore = new Date('2030-01-06T12:00:00Z');
const earlySameDay = new Date('2030-01-07T06:00:00Z');
const after = new Date('2030-01-07T08:10:00Z');

const next = (status: AppointmentStatus, actor: Actor, now: Date) =>
  nextStatuses({ status, startsAt }, actor, now);

describe('appointment state machine', () => {
  it('lets a doctor follow the normal path', () => {
    expect(next('pending', 'doctor', dayBefore)).toContain('confirmed');
    expect(next('confirmed', 'doctor', earlySameDay)).toContain('checked_in');
    expect(next('checked_in', 'doctor', after)).toEqual(['in_progress']);
    expect(next('in_progress', 'doctor', after)).toEqual(['completed']);
  });

  it('only lets a patient cancel, and not once it has started', () => {
    expect(next('pending', 'patient', dayBefore)).toEqual(['cancelled']);
    expect(next('confirmed', 'patient', dayBefore)).toEqual(['cancelled']);
    expect(next('confirmed', 'patient', after)).toEqual([]);
    expect(next('checked_in', 'patient', after)).toEqual([]);
  });

  it('lets a secretary run the front desk, but not the consultation', () => {
    expect(next('pending', 'secretary', dayBefore)).toEqual([
      'confirmed',
      'cancelled',
    ]);
    expect(next('confirmed', 'secretary', after)).toEqual([
      'checked_in',
      'no_show',
    ]);
    expect(next('checked_in', 'secretary', after)).toEqual([]);
    expect(next('in_progress', 'secretary', after)).toEqual([]);
  });

  it('checks the time', () => {
    expect(next('confirmed', 'doctor', dayBefore)).toEqual(['cancelled']);
    expect(next('confirmed', 'doctor', after)).toEqual([
      'checked_in',
      'no_show',
    ]);
    // An old request can be closed, but not confirmed.
    expect(next('pending', 'doctor', after)).toEqual(['cancelled']);
  });

  it.each(['completed', 'cancelled', 'no_show', 'rescheduled'] as const)(
    '%s is final',
    (status) => {
      for (const to of Object.values(AppointmentStatus)) {
        const result = checkTransition(
          { status, startsAt },
          to,
          'doctor',
          after,
        );
        expect(result).toMatchObject({ allowed: false, reason: 'state' });
      }
    },
  );

  it('tells a wrong person apart from a wrong moment', () => {
    const pending = { status: 'pending', startsAt } as const;
    expect(
      checkTransition(pending, 'confirmed', 'patient', dayBefore),
    ).toMatchObject({ reason: 'role' });
    expect(
      checkTransition(pending, 'completed', 'doctor', dayBefore),
    ).toMatchObject({ reason: 'state' });
  });
});
