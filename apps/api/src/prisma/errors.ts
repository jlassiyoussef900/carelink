import { Prisma } from '../generated/prisma/client.js';

/**
 * True when PostgreSQL refused a row because it overlaps another one: two
 * accepted appointments of a doctor, or two working periods on the same day.
 */
export function isOverlapError(error: unknown): boolean {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError)) return false;
  const meta = error.meta as
    { driverAdapterError?: { cause?: { code?: string } } } | undefined;
  return (
    error.code === 'P2039' && meta?.driverAdapterError?.cause?.code === '23P01'
  );
}

/** True when a unique column (an email, a name) already has this value. */
export function isUniqueError(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2002'
  );
}
