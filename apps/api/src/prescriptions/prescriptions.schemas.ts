import { z } from 'zod';

export const MAX_MEDICINES = 15;

const shortText = z.string().trim().min(1).max(100);

export const checkPrescriptionSchema = z.strictObject({
  medicines: z
    .array(z.strictObject({ name: shortText, dosage: shortText }))
    .min(1)
    .max(MAX_MEDICINES),
});
export type CheckPrescription = z.infer<typeof checkPrescriptionSchema>;
