import { z } from 'zod';
import { toMinutes } from './doses.js';

/** Free text from the prescription. PostgreSQL can't store `\0`. */
const text = (max: number) =>
  z
    .string()
    .trim()
    .min(1)
    .max(max)
    .regex(/^[^\0]*$/, 'Caractère non accepté');

const time = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Écrivez l’heure comme 08:30')
  .transform(toMinutes);

const units = z.int().min(0).max(1000);

export const treatmentIdSchema = z.uuid();

export const createTreatmentSchema = z
  .strictObject({
    medicineId: z.uuid().optional(),
    name: text(120),
    dose: text(120),
    times: z
      .array(time)
      .min(1)
      .max(6)
      .refine((times) => new Set(times).size === times.length, {
        message: 'Chaque heure une seule fois',
      })
      .transform((times) => times.toSorted((a, b) => a - b)),
    startDate: z.iso.date(),
    endDate: z.iso.date().optional(),
    instructions: text(500).optional(),
    unitsLeft: units.optional(),
    unitsPerDose: z.int().min(1).max(20).default(1),
  })
  .refine(({ startDate, endDate }) => !endDate || endDate >= startDate, {
    message: 'La fin est avant le début',
    path: ['endDate'],
  });
export type CreateTreatment = z.infer<typeof createTreatmentSchema>;

/** After a refill, or to stop counting (null). */
export const updateUnitsSchema = z.strictObject({
  unitsLeft: units.nullable(),
});
export type UpdateUnits = z.infer<typeof updateUnitsSchema>;

/** `status: null` takes back what was said about the dose. */
export const intakeSchema = z.strictObject({
  scheduledAt: z.iso.datetime().transform((value) => new Date(value)),
  status: z.enum(['taken', 'missed']).nullable(),
});
export type Intake = z.infer<typeof intakeSchema>;
