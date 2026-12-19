import { z } from 'zod';
import { tunisDate } from '../availability/tunis-time.js';

export const uuidSchema = z.uuid();

/** Born by `today`, and not 18 yet. Dates are YYYY-MM-DD, so they sort as text. */
export function isMinor(dateOfBirth: string, today: string): boolean {
  const adultIfBornBy = `${Number(today.slice(0, 4)) - 18}${today.slice(4)}`;
  return dateOfBirth <= today && dateOfBirth > adultIfBornBy;
}

const name = z
  .string()
  .trim()
  .min(1)
  .max(100)
  // PostgreSQL can't store this character.
  .refine((value) => !value.includes('\0'));
const relationship = z.enum(['parent', 'child', 'spouse', 'sibling', 'other']);

export const childSchema = z.strictObject({
  firstName: name,
  lastName: name,
  dateOfBirth: z.iso
    .date()
    .refine((value) => isMinor(value, tunisDate(new Date())), {
      message: 'Un profil sans compte est réservé aux moins de 18 ans',
    }),
  relationship,
  guardianConfirmed: z.literal(true),
});
export type NewChild = z.infer<typeof childSchema>;

const canSchema = z
  .strictObject({
    appointments: z.boolean(),
    treatments: z.boolean(),
    record: z.boolean(),
  })
  .refine((can) => can.appointments || can.treatments || can.record, {
    message: 'Choisissez au moins un accès',
  });
export type Can = z.infer<typeof canSchema>;

export const caregiverSchema = z.strictObject({
  email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
  relationship,
  can: canSchema,
});
export type NewCaregiver = z.infer<typeof caregiverSchema>;

export const changeLinkSchema = z.strictObject({ can: canSchema });
export type ChangeLink = z.infer<typeof changeLinkSchema>;
