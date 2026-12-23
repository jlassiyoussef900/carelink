# Testing

| Command (repo root) | What it runs |
|---|---|
| `npm test` | Unit tests of the API rules. No database needed |
| `npm run test:e2e -w api` | API requests against a real PostgreSQL database |

## How the e2e tests use the database

- Almost every test runs in a transaction that is rolled back (`apps/api/test/rolled-back.ts`), so it leaves nothing behind.
- A few tests need two real transactions at the same moment (`booking`, `rescheduling`, `same-moment`). They commit their rows with a unique tag and delete them at the end. Another test file can see these rows for a short time.
- Four test files run at a time (`maxWorkers` in `apps/api/vitest.config.e2e.ts`). With every file at once, Neon refused some transactions; with one file at a time, the suite took more than 8 minutes. With four, it takes about 110 seconds (356 tests, 2026-12-19).

- Sometimes a test process stops by itself ("Worker exited unexpectedly"), before or in the middle of its file. Seen several times on 2026-12-19, on one Windows computer, where a Next.js build crashed too. The cause isn't known: no test fails, and the same files pass in other runs (`pharmacies` five times in a row). Compare the number of tests with the last good run, and run the suite again.

- Last full run: 2026-12-23, on `feature/clinics`: 164 unit and 382 e2e tests, all passed, on two temporary Neon branches. Two runs in halves lost a test process each (5 and 7 tests missing, none failed). In quarters (`--shard=1/4` to `4/4`, two at a time with `--maxWorkers=2`, each on its own Neon branch) nothing was lost.

- Last full run on `main`: 2026-12-21, with #66: 164 unit and 371 e2e tests, all passed, on a temporary Neon branch. Before: 2026-12-20, after #59, 164 and 356. The run before it lost two test processes, with 328 tests passed and none failed.

## A bug the tests found

The doctor search sometimes answered 500. Prisma reads a doctor's profile first, then the account, specialty and city in separate queries, so a doctor deleted in between had a profile and no account. The search now leaves that doctor out, and the public profile answers 404 (`doctors.service.spec.ts`).

_To add: the browser and accessibility checks._
