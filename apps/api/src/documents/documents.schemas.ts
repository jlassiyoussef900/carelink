import { z } from 'zod';

export const documentIdSchema = z.uuid();
export const doctorIdSchema = z.uuid();

export const CATEGORIES = [
  'prescription',
  'lab_result',
  'imaging',
  'report',
  'vaccination',
  'invoice',
  'other',
] as const;

/** PostgreSQL can't store \0. */
const text = (max: number) =>
  z
    .string()
    .trim()
    .min(1)
    .max(max)
    .refine((value) => !value.includes('\0'), 'Caractère non accepté');
/** A day that has already come: a document is about the past. */
const day = z.iso
  .date()
  .refine((value) => value <= new Date().toISOString().slice(0, 10), {
    message: 'Cette date est dans le futur',
  });

/** The form fields sent with the file. Empty date: none. */
export const uploadSchema = z.strictObject({
  title: text(120),
  category: z.enum(CATEGORIES),
  documentDate: z
    .preprocess((value) => (value === '' ? undefined : value), day.optional())
    .transform((value) => value ?? null),
});
export type Upload = z.infer<typeof uploadSchema>;

export const updateSchema = z
  .strictObject({
    title: text(120).optional(),
    category: z.enum(CATEGORIES).optional(),
    documentDate: day.nullable().optional(),
    /** The text the AI read, as the patient checked or corrected it. */
    checkedText: z
      .string()
      .max(8000)
      .refine((value) => !value.includes('\0'), 'Caractère non accepté')
      .optional(),
  })
  .refine((body) => Object.keys(body).length > 0, 'Rien à modifier');
export type Update = z.infer<typeof updateSchema>;
