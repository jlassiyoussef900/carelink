import { z } from 'zod';

/** Optional text: missing, null and blank all become null. */
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((text) => text || null);

export const doctorIdSchema = z.uuid();

// strictObject: sending `verificationStatus` is an error, not silently ignored.
export const saveDoctorProfileSchema = z.strictObject({
  specialtyId: z.int().positive(),
  cityId: z.int().positive(),
  licenseNumber: z.string().trim().toUpperCase().min(3).max(50),
  bio: optionalText(1000),
  clinicAddress: optionalText(200),
});
export type SaveDoctorProfile = z.infer<typeof saveDoctorProfileSchema>;
