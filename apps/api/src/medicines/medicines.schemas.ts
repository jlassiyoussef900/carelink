import { z } from 'zod';

export const medicineIdSchema = z.uuid();

export const searchMedicinesSchema = z.strictObject({
  q: z
    .string()
    .trim()
    .max(100)
    // PostgreSQL can't store this character, so it can't search for it either.
    .refine((text) => !text.includes('\0'))
    .optional(),
});
export type SearchMedicines = z.infer<typeof searchMedicinesSchema>;
