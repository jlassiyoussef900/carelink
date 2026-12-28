import { z } from 'zod';
import { MAX_PAGE } from '../doctors/doctor-search.js';
import { ClinicKind } from '../generated/prisma/client.js';
import { pharmacistSchema } from '../pharmacies/pharmacies.schemas.js';

const MAX_ID = 2_147_483_647;

export const uuidSchema = z.uuid();
/** The id of a department, from the address of the route. */
export const departmentIdSchema = z
  .string()
  .regex(/^\d+$/, 'Écrivez un nombre entier')
  .transform(Number)
  .pipe(z.number().int().positive().max(MAX_ID));

/** A form field left empty arrives as ''. It means "nothing". */
const emptyToUndefined = (value: unknown) => (value === '' ? undefined : value);
/** PostgreSQL can't store \0. */
const text = (max: number) =>
  z
    .string()
    .trim()
    .min(1)
    .max(max)
    .refine((value) => !value.includes('\0'), 'Caractère non accepté');
const optionalText = (max: number) =>
  z
    .preprocess(
      (value) =>
        typeof value === 'string' && !value.trim() ? undefined : value,
      text(max).nullish(),
    )
    .transform((value) => value ?? null);
const phone = z
  .preprocess(
    emptyToUndefined,
    z
      .string()
      .trim()
      .regex(/^\+?[0-9 ]{8,20}$/, 'Numéro de téléphone incorrect')
      .nullish(),
  )
  .transform((value) => value ?? null);

export const searchClinicsSchema = z.strictObject({
  q: z.preprocess(emptyToUndefined, text(100).optional()),
  cityId: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().positive().max(MAX_ID).optional(),
  ),
  page: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().min(1).max(MAX_PAGE).default(1),
  ),
});
export type SearchClinics = z.infer<typeof searchClinicsSchema>;

/** The first account of a clinic: same fields as a pharmacist's. */
export const createClinicSchema = z.strictObject({
  name: text(120),
  kind: z.enum(ClinicKind),
  cityId: z.number().int().positive().max(MAX_ID),
  address: text(200),
  phone,
  user: pharmacistSchema,
});
export type CreateClinic = z.infer<typeof createClinicSchema>;

/** What the clinic changes itself. The name and the kind stay the admin's. */
export const clinicProfileSchema = z.strictObject({
  address: text(200),
  phone,
  presentation: optionalText(1000),
});
export type ClinicProfile = z.infer<typeof clinicProfileSchema>;

export const departmentSchema = z.strictObject({
  name: text(120),
  services: optionalText(500),
});
export type DepartmentInput = z.infer<typeof departmentSchema>;

const departmentId = z.number().int().positive().max(MAX_ID).nullable();
export const inviteSchema = z.strictObject({
  doctorId: z.uuid(),
  departmentId,
});
export type InviteInput = z.infer<typeof inviteSchema>;
export const placeSchema = z.strictObject({ departmentId });
export type PlaceInput = z.infer<typeof placeSchema>;
