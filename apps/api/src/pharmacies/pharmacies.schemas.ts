import { z } from 'zod';
import { MAX_PAGE } from '../doctors/doctor-search.js';
import { toMinutes } from './opening.js';

export const pharmacyIdSchema = z.uuid();
export const medicineIdSchema = z.uuid();
export const dutyIdSchema = z.uuid();

/** A form field left empty arrives as ''. It means "no filter". */
const emptyToUndefined = (value: unknown) => (value === '' ? undefined : value);
/** PostgreSQL can't store \0. */
const text = (max: number) =>
  z
    .string()
    .trim()
    .min(1)
    .max(max)
    .refine((value) => !value.includes('\0'), 'Caractère non accepté');
const wholeNumber = (max: number) =>
  z
    .string()
    .regex(/^\d+$/, 'Écrivez un nombre entier')
    .transform(Number)
    .pipe(z.number().int().positive().max(max));
/** A checkbox of a GET form: "true" when ticked, absent otherwise. */
const flag = z.preprocess(
  emptyToUndefined,
  z
    .enum(['true', 'false'])
    .optional()
    .transform((value) => value === 'true'),
);

// strictObject: an unknown parameter is a 400, not silently ignored.
export const searchPharmaciesSchema = z.strictObject({
  q: z
    .string()
    .trim()
    .max(100)
    .regex(/^[^\0]*$/, 'Caractère non accepté')
    .optional()
    .transform((value) => (value ? value.split(/\s+/) : []))
    .refine((words) => words.length <= 5, '5 mots au maximum'),
  cityId: z.preprocess(emptyToUndefined, wholeNumber(2_147_483_647).optional()),
  /** Open now: in its hours, or on duty. */
  open: flag,
  /** On duty now or in the coming 24 hours. */
  duty: flag,
  /** Only the pharmacies that say they have this medicine. */
  medicineId: z.preprocess(emptyToUndefined, z.uuid().optional()),
  page: z.preprocess(emptyToUndefined, wholeNumber(MAX_PAGE).default(1)),
});
export type SearchPharmacies = z.infer<typeof searchPharmaciesSchema>;

/** "HH:MM"; "24:00" only when `end` is true. */
const time = (end = false) =>
  z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$|^24:00$/, 'Écrivez l’heure comme 08:30')
    .refine((value) => end || value !== '24:00', 'Écrivez l’heure comme 08:30')
    .transform(toMinutes);

export const hoursSchema = z
  .strictObject({
    hours: z
      .array(
        z
          .strictObject({
            weekday: z.number().int().min(1).max(7),
            opensAt: time(),
            closesAt: time(true),
          })
          .refine((row) => row.opensAt < row.closesAt, {
            message: 'Une plage doit fermer après son ouverture',
          }),
      )
      .max(28),
  })
  .refine(
    ({ hours }) =>
      hours.every((a, i) =>
        hours.every(
          (b, j) =>
            i === j ||
            a.weekday !== b.weekday ||
            a.closesAt <= b.opensAt ||
            b.closesAt <= a.opensAt,
        ),
      ),
    { message: 'Deux plages du même jour se chevauchent' },
  );
export type HoursInput = z.infer<typeof hoursSchema>;

/** A duty: from `from` on `date` to `to`, the next day when `to` is not after `from`. */
export const dutySchema = z.strictObject({
  date: z.iso.date(),
  from: time(),
  to: time(),
});
export type DutyInput = z.infer<typeof dutySchema>;

export const stockSchema = z.strictObject({
  status: z.enum(['available', 'low', 'out_of_stock']),
});
export type StockInput = z.infer<typeof stockSchema>;

export const pharmacistSchema = z.strictObject({
  firstName: text(100),
  lastName: text(100),
  email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
  password: z.string().min(8).max(72),
});
export type PharmacistInput = z.infer<typeof pharmacistSchema>;

export const createPharmacySchema = z.strictObject({
  name: text(120),
  cityId: z.number().int().positive().max(2_147_483_647),
  address: text(200),
  phone: z
    .preprocess(
      emptyToUndefined,
      z
        .string()
        .trim()
        .regex(/^\+?[0-9 ]{8,20}$/, 'Numéro de téléphone incorrect')
        .nullish(),
    )
    .transform((value) => value ?? null),
  pharmacist: pharmacistSchema,
});
export type CreatePharmacy = z.infer<typeof createPharmacySchema>;
