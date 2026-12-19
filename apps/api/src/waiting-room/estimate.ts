/** How the time of one consultation was guessed. */
export type EstimateBasis = 'today' | 'appointments';

const MINUTE = 60_000;
/** Below that, today's consultations say too little. */
export const MIN_SAMPLES = 2;
/** When nothing better is known. */
const DEFAULT_MINUTES = 20;
/** A consultation running late still takes a little longer. */
const AT_LEAST_LEFT = 5;

/**
 * The usual length of one consultation, in minutes: the average of today's
 * real ones when there are enough, otherwise the average booked length.
 */
export function consultationMinutes(
  done: { startedAt: Date; completedAt: Date }[],
  booked: { startsAt: Date; endsAt: Date }[],
): { minutes: number; basis: EstimateBasis } {
  const average = (lengths: number[]) =>
    lengths.reduce((sum, length) => sum + length, 0) / lengths.length / MINUTE;
  const clamp = (minutes: number) => Math.min(90, Math.max(5, minutes));
  if (done.length >= MIN_SAMPLES) {
    return {
      minutes: clamp(
        average(
          done.map((c) => c.completedAt.getTime() - c.startedAt.getTime()),
        ),
      ),
      basis: 'today',
    };
  }
  if (booked.length > 0) {
    return {
      minutes: clamp(
        average(booked.map((a) => a.endsAt.getTime() - a.startsAt.getTime())),
      ),
      basis: 'appointments',
    };
  }
  return { minutes: DEFAULT_MINUTES, basis: 'appointments' };
}

/**
 * Minutes until this patient's turn, rounded up to 5: what is left of the
 * consultation running now, then one consultation per patient ahead.
 * Only an estimate: the doctor can take patients in another order.
 */
export function waitMinutes({
  ahead,
  perConsultation,
  runningSince,
  now,
}: {
  ahead: number;
  perConsultation: number;
  runningSince: Date | null;
  now: Date;
}) {
  const running = runningSince
    ? Math.max(
        perConsultation - (now.getTime() - runningSince.getTime()) / MINUTE,
        AT_LEAST_LEFT,
      )
    : 0;
  const total = running + ahead * perConsultation;
  return Math.ceil(total / 5) * 5;
}
