import { z } from 'zod';
import { ConsultationType, Language } from '../generated/prisma/client.js';

/** Optional text: missing, null and blank all become null. */
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((text) => text || null);

const unique = <T>(list: T[]) => [...new Set(list)];

export const doctorIdSchema = z.uuid();

// strictObject: sending `verificationStatus` is an error, not silently ignored.
export const saveDoctorProfileSchema = z.strictObject({
  specialtyId: z.int().positive(),
  cityId: z.int().positive(),
  licenseNumber: z.string().trim().toUpperCase().min(3).max(50),
  bio: optionalText(1000),
  clinicAddress: optionalText(200),
  languages: z.array(z.enum(Language)).max(5).default([]).transform(unique),
  consultationTypes: z
    .array(z.enum(ConsultationType))
    .min(1)
    .max(2)
    .default(['clinic'])
    .transform(unique),
});
export type SaveDoctorProfile = z.infer<typeof saveDoctorProfileSchema>;
