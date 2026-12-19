import { z } from 'zod';
import { tunisDate } from '../availability/tunis-time.js';

export const uuidSchema = z.uuid();

const text = (max: number) =>
  z
    .string()
    .trim()
    .min(1)
    .max(max)
    // PostgreSQL can't store this character.
    .refine((value) => !value.includes('\0'));
const optionalText = (max: number) => text(max).optional();

/** YYYY-MM-DD, compared as text: the format sorts like the dates. */
const day = z.iso.date();
const notInFuture = day.refine((value) => value <= tunisDate(new Date()), {
  message: 'Cette date est dans le futur',
});

const condition = z.strictObject({
  kind: z.literal('condition'),
  title: text(200),
  occurredOn: notInFuture,
  endedOn: notInFuture.optional(),
  details: optionalText(2000),
});
const allergy = z.strictObject({
  kind: z.literal('allergy'),
  title: text(200),
  occurredOn: notInFuture,
  reaction: optionalText(500),
  severity: z.enum(['mild', 'moderate', 'severe']).optional(),
  details: optionalText(2000),
});
const vaccination = z.strictObject({
  kind: z.literal('vaccination'),
  title: text(200),
  occurredOn: notInFuture,
  dose: optionalText(100),
  details: optionalText(2000),
});
/** Its date is the appointment's day, so it has none of its own. */
const consultation = z.strictObject({
  kind: z.literal('consultation'),
  appointmentId: z.uuid(),
  title: text(200),
  details: text(4000),
  followUpOn: day.optional(),
});

export const entrySchema = z
  .discriminatedUnion('kind', [condition, allergy, vaccination, consultation])
  .refine(
    (entry) =>
      entry.kind !== 'condition' ||
      !entry.endedOn ||
      entry.endedOn >= entry.occurredOn,
    { message: 'La fin est avant le début', path: ['endedOn'] },
  );
export type EntryBody = z.infer<typeof entrySchema>;

export const ENTRY_KINDS = [
  'condition',
  'allergy',
  'vaccination',
  'consultation',
] as const;
export const timelineQuerySchema = z.strictObject({
  kind: z.enum(ENTRY_KINDS).optional(),
});
export type TimelineQuery = z.infer<typeof timelineQuerySchema>;

export const shareSchema = z.strictObject({ doctorId: z.uuid() });
export type ShareBody = z.infer<typeof shareSchema>;
