import { z } from 'zod';
import { MAX_PAGE } from '../doctors/doctor-search.js';
import { pharmacistSchema } from '../pharmacies/pharmacies.schemas.js';

export const labIdSchema = z.uuid();
export const patientIdSchema = z.uuid();

/** A form field left empty arrives as ''. It means "no filter". */
const emptyToUndefined = (value: unknown) => (value === '' ? undefined : value);
/** PostgreSQL can't store \0. */
const text = (max: number) =>
  z
    .string()
    .trim()
    .min(1)
    .max(max)
    .refine((value) => !value.includes('\0'), 'Invalid character');

export const searchLabsSchema = z.strictObject({
  q: z.preprocess(emptyToUndefined, text(100).optional()),
  cityId: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().positive().max(2_147_483_647).optional(),
  ),
  page: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().min(1).max(MAX_PAGE).default(1),
  ),
});
export type SearchLabs = z.infer<typeof searchLabsSchema>;

/** The first account of a lab: same fields as a pharmacist's. */
export const labUserSchema = pharmacistSchema;
export type LabUserInput = z.infer<typeof labUserSchema>;

export const createLabSchema = z.strictObject({
  name: text(120),
  cityId: z.number().int().positive().max(2_147_483_647),
  address: text(200),
  phone: z
    .preprocess(
      emptyToUndefined,
      z
        .string()
        .trim()
        .regex(/^\+?[0-9 ]{8,20}$/, 'Invalid phone number')
        .nullish(),
    )
    .transform((value) => value ?? null),
  user: labUserSchema,
});
export type CreateLab = z.infer<typeof createLabSchema>;

/** The whole list of services, sent at once. Price in dinars, 3 decimals. */
export const servicesSchema = z.strictObject({
  services: z
    .array(
      z.strictObject({
        name: text(120),
        price: z.number().min(0).max(10_000).multipleOf(0.001).nullable(),
        delayDays: z.number().int().min(0).max(60).nullable(),
      }),
    )
    .max(40)
    .refine(
      (list) =>
        new Set(list.map((s) => s.name.toLowerCase())).size === list.length,
      'Two services have the same name',
    ),
});
export type ServicesInput = z.infer<typeof servicesSchema>;

/** A day that has already come: a result is about the past. */
const day = z.iso
  .date()
  .refine((value) => value <= new Date().toISOString().slice(0, 10), {
    message: 'The date is in the future',
  });

/** The form fields sent with a result. */
export const resultSchema = z.strictObject({
  patientId: z.uuid(),
  title: text(120),
  documentDate: z
    .preprocess((value) => (value === '' ? undefined : value), day.optional())
    .transform((value) => value ?? null),
});
export type ResultInput = z.infer<typeof resultSchema>;
