import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'prisma/config';

// `neon init` writes the connection strings to the repo root, not to this folder.
const envFile = resolve(import.meta.dirname, '../../.env.local');
if (existsSync(envFile)) process.loadEnvFile(envFile);

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  datasource: {
    // Migrations need the direct connection; Neon's pooled one can't hold their lock.
    // Empty is allowed so that `prisma generate` works before the database is set up.
    url: process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL || '',
  },
});
