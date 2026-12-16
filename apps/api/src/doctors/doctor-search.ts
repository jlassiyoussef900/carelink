import { z } from 'zod';
import type { Prisma } from '../generated/prisma/client.js';

export const PAGE_SIZE = 20;
const MAX_WORDS = 5;

/** A form field left empty arrives as ''. It means "no filter". */
const emptyToUndefined = (value: unknown) => (value === '' ? undefined : value);

const optionalId = z.preprocess(
  emptyToUndefined,
  z.coerce.number().int().positive().optional(),
);

// strictObject: an unknown parameter is a 400, not silently ignored.
export const searchDoctorsSchema = z.strictObject({
  /** Becomes the list of words, e.g. "Amira Trab" -> ["Amira", "Trab"]. */
  q: z
    .string()
    .trim()
    .max(100)
    .optional()
    .transform((text) => (text ? text.split(/\s+/) : []))
    .refine((words) => words.length <= MAX_WORDS, {
      message: `Use at most ${MAX_WORDS} words`,
    }),
  specialtyId: optionalId,
  cityId: optionalId,
  page: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().positive().default(1),
  ),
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
  query: Pick<SearchDoctorsQuery, 'q' | 'specialtyId' | 'cityId'>,
): Prisma.DoctorProfileWhereInput {
  return {
    verificationStatus: 'verified',
    user: { status: 'active' },
    ...(query.specialtyId !== undefined && { specialtyId: query.specialtyId }),
    ...(query.cityId !== undefined && { cityId: query.cityId }),
    // Every word must be in the first name or the last name.
    AND: query.q.map((word) => {
      const contains = {
        contains: escapeLike(word),
        mode: 'insensitive' as const,
      };
      return { user: { OR: [{ firstName: contains }, { lastName: contains }] } };
    }),
  };
}
