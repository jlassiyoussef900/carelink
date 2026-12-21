import { consultationMinutes, waitMinutes } from './estimate.js';

const at = (minutes: number) => new Date(Date.UTC(2030, 0, 7, 8, minutes));
const done = (start: number, end: number) => ({
  startedAt: at(start),
  completedAt: at(end),
});
const booked = (start: number, end: number) => ({
  startsAt: at(start),
  endsAt: at(end),
});

describe('waiting-room estimate', () => {
  it('uses today’s consultations once there are two', () => {
    expect(
      consultationMinutes([done(0, 12), done(20, 38)], [booked(0, 30)]),
    ).toEqual({ minutes: 15, basis: 'today' });
    expect(
      consultationMinutes([done(0, 12)], [booked(0, 30), booked(30, 50)]),
    ).toEqual({ minutes: 25, basis: 'appointments' });
    expect(consultationMinutes([], [])).toEqual({
      minutes: 20,
      basis: 'appointments',
    });
  });

  it('keeps the length between 5 and 90 minutes', () => {
    expect(consultationMinutes([done(0, 1), done(2, 3)], []).minutes).toBe(5);
    expect(consultationMinutes([], [booked(0, 300)]).minutes).toBe(90);
  });

  it('adds what is left of the running consultation', () => {
    const base = { perConsultation: 15, now: at(30) };
    expect(waitMinutes({ ...base, ahead: 0, runningSince: null })).toBe(0);
    expect(waitMinutes({ ...base, ahead: 2, runningSince: null })).toBe(30);
    // Running for 7 minutes: about 8 left, then 1 patient: 23, so 25.
    expect(waitMinutes({ ...base, ahead: 1, runningSince: at(23) })).toBe(25);
    // Running late: still at least 5 minutes.
    expect(waitMinutes({ ...base, ahead: 0, runningSince: at(0) })).toBe(5);
  });
});
