import { z } from 'zod';
import { MAX_PAGE } from '../doctors/doctor-search.js';

/** A form field left empty arrives as ''. It means "no filter". */
const emptyToUndefined = (value: unknown) => (value === '' ? undefined : value);

export const insightsSchema = z.strictObject({
  days: z.preprocess(
    emptyToUndefined,
    z.enum(['7', '30', '90']).default('30').transform(Number),
  ),
});
export type InsightsQuery = z.infer<typeof insightsSchema>;

/** The first letters of the actions of each type, as written in `audit_logs`. */
export const HISTORY_TYPES = {
  health: [
    'medical_',
    'record_share.',
    'document.',
    'lab.result_sent',
    'lab.allowed',
    'lab.withdrawn',
  ],
  accounts: [
    'doctor.',
    'user.',
    'account.',
    'secretary.',
    'pharmac',
    'lab.created',
    'lab_user.',
    'clinic',
  ],
  family: ['family_'],
  lists: ['specialty.', 'city.'],
} as const;
type HistoryType = keyof typeof HISTORY_TYPES;

const day = z.preprocess(emptyToUndefined, z.iso.date().optional());

export const historySchema = z
  .strictObject({
    type: z.preprocess(
      emptyToUndefined,
      z.enum(Object.keys(HISTORY_TYPES) as HistoryType[]).optional(),
    ),
    from: day,
    to: day,
    page: z.preprocess(
      emptyToUndefined,
      z
        .string()
        .regex(/^\d+$/, 'Écrivez un nombre entier')
        .transform(Number)
        .pipe(z.number().int().positive().max(MAX_PAGE))
        .default(1),
    ),
  })
  .refine(({ from, to }) => !from || !to || from <= to, {
    message: 'La fin est avant le début',
    path: ['to'],
  });
export type HistoryQuery = z.infer<typeof historySchema>;
