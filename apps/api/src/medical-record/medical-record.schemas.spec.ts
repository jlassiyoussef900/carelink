import { tunisDate } from '../availability/tunis-time.js';
import { entrySchema, timelineQuerySchema } from './medical-record.schemas.js';

const today = tunisDate(new Date());
const ok = (body: unknown) => entrySchema.safeParse(body).success;

describe('entrySchema', () => {
  it('accepts each kind with its own fields', () => {
    expect(
      ok({ kind: 'condition', title: 'Asthme', occurredOn: '2015-03-01' }),
    ).toBe(true);
    expect(
      ok({
        kind: 'allergy',
        title: 'Pénicilline',
        occurredOn: '2020-01-10',
        reaction: 'Urticaire',
        severity: 'moderate',
      }),
    ).toBe(true);
    expect(
      ok({
        kind: 'vaccination',
        title: 'Hépatite B',
        occurredOn: today,
        dose: '2e dose',
      }),
    ).toBe(true);
    expect(
      ok({
        kind: 'consultation',
        appointmentId: '01a27b13-0000-7000-8000-000000000000',
        title: 'Toux',
        details: 'Bronchite. Repos.',
        followUpOn: '2099-01-01',
      }),
    ).toBe(true);
  });

  it('refuses the fields of another kind', () => {
    expect(
      ok({ kind: 'condition', title: 'Asthme', occurredOn: today, dose: '1' }),
    ).toBe(false);
    expect(
      ok({
        kind: 'vaccination',
        title: 'BCG',
        occurredOn: today,
        severity: 'mild',
      }),
    ).toBe(false);
  });

  it('refuses events in the future, but not a follow-up', () => {
    expect(
      ok({ kind: 'vaccination', title: 'BCG', occurredOn: '2099-01-01' }),
    ).toBe(false);
  });

  it('refuses an end before the start', () => {
    expect(
      ok({
        kind: 'condition',
        title: 'Grippe',
        occurredOn: '2024-02-10',
        endedOn: '2024-02-01',
      }),
    ).toBe(false);
  });

  it('refuses empty or missing text', () => {
    expect(ok({ kind: 'condition', title: '  ', occurredOn: today })).toBe(
      false,
    );
    expect(
      ok({
        kind: 'consultation',
        appointmentId: '01a27b13-0000-7000-8000-000000000000',
        title: 'Toux',
      }),
    ).toBe(false);
    expect(ok({ kind: 'note', title: 'x', occurredOn: today })).toBe(false);
  });
});

describe('timelineQuerySchema', () => {
  it('accepts a kind or nothing, and nothing else', () => {
    expect(timelineQuerySchema.safeParse({}).success).toBe(true);
    expect(timelineQuerySchema.safeParse({ kind: 'allergy' }).success).toBe(
      true,
    );
    expect(timelineQuerySchema.safeParse({ kind: 'x' }).success).toBe(false);
    expect(timelineQuerySchema.safeParse({ page: '2' }).success).toBe(false);
  });
});
