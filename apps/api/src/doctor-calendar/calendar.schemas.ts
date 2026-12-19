import { z } from 'zod';

export const appointmentIdSchema = z.uuid();
export const timeOffIdSchema = z.uuid();

const date = z.iso.date();

export const weekQuerySchema = z.strictObject({
  /** Any day of the week to show; this week when absent. */
  week: z.preprocess(
    (value) => (value === '' ? undefined : value),
    date.optional(),
  ),
});
export type WeekQuery = z.infer<typeof weekQuerySchema>;

export const timeOffSchema = z
  .strictObject({
    startsOn: date,
    endsOn: date,
    reason: z
      .string()
      .trim()
      .max(120)
      .refine((value) => !value.includes('\0'), 'Caractère non accepté')
      .optional()
      .transform((value) => value || null),
  })
  .refine((body) => body.endsOn >= body.startsOn, {
    message: 'Le dernier jour est avant le premier',
  });
export type TimeOffInput = z.infer<typeof timeOffSchema>;

export const noteSchema = z.strictObject({
  text: z
    .string()
    .trim()
    .min(1)
    .max(4000)
    .refine((value) => !value.includes('\0'), 'Caractère non accepté'),
  /** A day to see or call the patient again; null for none. */
  followUpOn: date.nullable().optional(),
  followUpDone: z.boolean().optional(),
});
export type NoteInput = z.infer<typeof noteSchema>;
