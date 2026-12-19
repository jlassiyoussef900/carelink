import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vitest/config';

// Same file as the app and Prisma use. Values already in the environment win.
const envFile = resolve(import.meta.dirname, '../../.env.local');
if (existsSync(envFile)) process.loadEnvFile(envFile);

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    testTimeout: 30_000, // the database is remote
    // With every file at once, Neon refuses some transactions ("Unable to start
    // a transaction in the given time").
    maxWorkers: 4,
  },
});
