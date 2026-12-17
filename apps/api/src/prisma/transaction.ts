import type { Prisma } from '../generated/prisma/client.js';
import type { PrismaService } from './prisma.service.js';

type Db = PrismaService | Prisma.TransactionClient;

/**
 * Runs `work` in a transaction. When `db` is already a transaction client
 * (the e2e tests run the API inside one that is rolled back), `work` runs in
 * that transaction instead, because a transaction can't be opened inside it.
 */
export function inTransaction<T>(
  db: Db,
  work: (tx: Prisma.TransactionClient) => Promise<T>,
): Promise<T> {
  const open = (db as { $transaction?: unknown }).$transaction;
  return typeof open === 'function'
    ? (db as PrismaService).$transaction(work)
    : work(db as Prisma.TransactionClient);
}
