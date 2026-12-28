import { z } from 'zod';
import { MAX_PAGE, PAGE_SIZE } from '../doctors/doctor-search.js';

export { PAGE_SIZE };

/** A form field left empty arrives as ''. It means "no filter". */
const emptyToUndefined = (value: unknown) => (value === '' ? undefined : value);

const name = (max: number) => z.string().trim().min(1).max(max);
const optionalName = z
  .string()
  .trim()
  .max(100)
  .nullish()
  .transform((text) => text || null);

export const userIdSchema = z.uuid();
export const doctorIdSchema = z.uuid();

export const doctorListSchema = z.strictObject({
  status: z.preprocess(
    emptyToUndefined,
    z.enum(['pending', 'verified', 'rejected']).default('pending'),
  ),
});
export type DoctorListQuery = z.infer<typeof doctorListSchema>;

export const verificationSchema = z.strictObject({
  status: z.enum(['verified', 'rejected']),
});
export type Verification = z.infer<typeof verificationSchema>;

export const userSearchSchema = z.strictObject({
  q: z
    .string()
    .trim()
    .max(100)
    .regex(/^[^\0]*$/, 'Caractère non accepté')
    .optional()
    .transform((text) => (text ? text.split(/\s+/).slice(0, 5) : [])),
  role: z.preprocess(
    emptyToUndefined,
    z
      .enum([
        'patient',
        'doctor',
        'secretary',
        'admin',
        'pharmacist',
        'lab',
        'clinic',
      ])
      .optional(),
  ),
  page: z.preprocess(
    emptyToUndefined,
    z
      .string()
      .regex(/^\d+$/, 'Écrivez un nombre entier')
      .transform(Number)
      .pipe(z.number().int().positive().max(MAX_PAGE))
      .default(1),
  ),
});
export type UserSearchQuery = z.infer<typeof userSearchSchema>;

export const userStatusSchema = z.strictObject({
  status: z.enum(['active', 'suspended']),
});
export type UserStatusChange = z.infer<typeof userStatusSchema>;

/** Same rules as the sign-up form. */
export const createSecretarySchema = z.strictObject({
  firstName: name(100),
  lastName: name(100),
  email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
  password: z.string().min(8).max(72),
});
export type CreateSecretary = z.infer<typeof createSecretarySchema>;

export const createSpecialtySchema = z.strictObject({
  name: name(100),
  nameAr: optionalName,
});
export type CreateSpecialty = z.infer<typeof createSpecialtySchema>;

export const createCitySchema = z.strictObject({
  name: name(100),
  governorate: name(100),
  nameAr: optionalName,
});
export type CreateCity = z.infer<typeof createCitySchema>;
