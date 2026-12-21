import { z } from 'zod';
import {
  ConsultationType,
  Language,
  type Prisma,
} from '../generated/prisma/client.js';

export const PAGE_SIZE = 20;
const MAX_WORDS = 5;

/** A form field left empty arrives as ''. It means "no filter". */
const emptyToUndefined = (value: unknown) => (value === '' ? undefined : value);

/** PostgreSQL `integer`, the type of the specialty and city ids. */
const MAX_ID = 2_147_483_647;
/** 1000 pages of 20 is far more doctors than we will have; stops absurd OFFSETs. */
export const MAX_PAGE = 1000;

/** "12" -> 12. Only digits: no "1e2", "0x10", spaces or decimals. */
const wholeNumber = (max: number) =>
  z
    .string()
    .regex(/^\d+$/, 'Écrivez un nombre entier')
    .transform(Number)
    .pipe(z.number().int().positive().max(max));

const optionalId = z.preprocess(
  emptyToUndefined,
  wholeNumber(MAX_ID).optional(),
);

// strictObject: an unknown parameter is a 400, not silently ignored.
export const searchDoctorsSchema = z.strictObject({
  /** Becomes the list of words, e.g. "Amira Trab" -> ["Amira", "Trab"]. */
  q: z
    .string()
    .trim()
    .max(100)
    .regex(/^[^\0]*$/, 'Caractère non accepté')
    .optional()
    .transform((text) => (text ? text.split(/\s+/) : []))
    .refine((words) => words.length <= MAX_WORDS, {
      message: `${MAX_WORDS} mots au maximum`,
    }),
  specialtyId: optionalId,
  cityId: optionalId,
  language: z.preprocess(emptyToUndefined, z.enum(Language).optional()),
  consultationType: z.preprocess(
    emptyToUndefined,
    z.enum(ConsultationType).optional(),
  ),
  /** Free within this many days, today included. */
  within: z.preprocess(
    emptyToUndefined,
    z.enum(['1', '3', '7']).transform(Number).optional(),
  ),
  /** By name when left out. */
  sort: z.preprocess(emptyToUndefined, z.enum(['name', 'nextSlot']).optional()),
  page: z.preprocess(emptyToUndefined, wholeNumber(MAX_PAGE).default(1)),
});
export type SearchDoctorsQuery = z.infer<typeof searchDoctorsSchema>;

/**
 * Prisma passes `contains` to LIKE without escaping, so `%` and `_` would be
 * wildcards (checked on Prisma 7). Backslash is PostgreSQL's LIKE escape.
 */
export function escapeLike(text: string): string {
  return text.replace(/[\\%_]/g, '\\$&');
}

/** Who appears in the search: the same rule as the public profile, plus the filters. */
export function buildSearchWhere(
  query: Pick<
    SearchDoctorsQuery,
    'q' | 'specialtyId' | 'cityId' | 'language' | 'consultationType'
  >,
): Prisma.DoctorProfileWhereInput {
  return {
    verificationStatus: 'verified',
    user: { status: 'active' },
    ...(query.specialtyId !== undefined && { specialtyId: query.specialtyId }),
    ...(query.cityId !== undefined && { cityId: query.cityId }),
    ...(query.language && { languages: { has: query.language } }),
    ...(query.consultationType && {
      consultationTypes: { has: query.consultationType },
    }),
    // Every word must be in the first name or the last name.
    AND: query.q.map((word) => {
      const contains = {
        contains: escapeLike(word),
        mode: 'insensitive' as const,
      };
      return {
        user: { OR: [{ firstName: contains }, { lastName: contains }] },
      };
    }),
  };
}
