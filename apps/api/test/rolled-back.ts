import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient, type Prisma } from '../src/generated/prisma/client.js';

class Rollback extends Error {}

/**
 * Gives a test a transaction that is always rolled back. These tests run on the
 * shared database, so they must leave nothing behind.
 */
export function useRolledBack() {
  let prisma: PrismaClient;

  beforeAll(() => {
    prisma = new PrismaClient({
      adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
    });
  });
  afterAll(() => prisma.$disconnect());

  return async (test: (tx: Prisma.TransactionClient) => Promise<void>) => {
    await prisma
      .$transaction(
        async (tx) => {
          await test(tx);
          throw new Rollback();
        },
        // Connecting to the remote database can take longer than the default 2 s.
        { maxWait: 15_000, timeout: 25_000 },
      )
      .catch((error: unknown) => {
        if (!(error instanceof Rollback)) throw error;
      });
  };
}
