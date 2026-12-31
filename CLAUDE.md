# CareLink: shared Claude handoff file

**Read this whole file at the start of every session. Update it at the end of every feature (in the same pull request).**

Three people build this project, each on their own computer and GitHub account (Khalil joined on 2026-12-19):

| Person | GitHub | Role |
|---|---|---|
| Youssef | `jlassiyoussef900` | Co-founder / developer |
| Oumayma | `oumaymabentaher` | Co-founder / developer |
| Khalil (Mohamed Khalil Saddem) | `khalilsaddem4-hash` | Developer, testing and small fixes |

Deadline: **31 December 2026** (university project; postponed from the 24th, told by Youssef on 2026-12-23). Older dates further down were written before that.

## ▶ NEXT TASKS (read this first)

Claude: figure out who you are talking to (ask "Are you Youssef, Oumayma or Khalil?" if unclear, or check `git config user.name`), then do **that person's** next task below. Follow the "Session routine" section.

**Youssef (`jlassiyoussef900`):**
0. **`feature/clinics` (row 13) is built** (2026-12-23) and waits for Oumayma's review. **After the merge:** `npm run db:deploy`, then `npm run db:seed` on the shared database (tell each other first). Not before.
1. **The report text is complete** (2026-12-21): #74 and #75 merged, both "What we learned" written. #70 (Khalil's CNAM date) is merged. The demo was rehearsed on a copy of the database, every step works: `documentation/demo-script.md`, with 23 pictures in `documentation/images/demo/`.
2. Review Oumayma's next pull requests ("upgrades") when she opens them. Building stops on the evening of 22 December, so only small changes that don't touch the demo steps.
3. **Khalil's #73** (manual tests): merge it if it is redone by hand by 22 December, 20:00; otherwise close it.
4. **Rehearse the demo together** with Oumayma, once, with the time measured.
5. **Last day:** recount the figures in the report (commits, pull requests; the tests, pages, routes and tables didn't change on 2026-12-21), then the final PDF without the "Draft" line, through a pull request (the draft look is approved).
6. **Morning of the demo:** tell Oumayma, `npm run db:seed`, then the checks at the top of the demo script.
7. #29 (Oumayma's ideas): approved, waiting for Oumayma to update and merge it.

**Oumayma (`oumaymabentaher`):** everything that is still open for you, in order.

*Now*
1. Everything up to #67 is merged (#64, #65 and #66 reviewed and merged by Youssef on 2026-12-20 and 21; #67, Youssef's hand-testing fixes, also merged). The shared database has every migration (checked on 2026-12-21). #66 had two small notes: the old week stays on screen while the next loads (fixed in #69, merged by Youssef on 2026-12-21), and the hidden doctors are forgotten on reload.
2. #69 `fix/calendar-week-loading` was reviewed and merged by Youssef on 2026-12-21 (Khalil's #71 was closed). Building stops on the evening of 22 December.
3. The report: sections 7, 8, 9, 11 and 14 and your features in 5 are written, with the five diagrams and four pictures (PR #72, approved and merged by Youssef on 2026-12-21). Still to do: recount the figures and update section 14 on the 23rd.
4. The AI test (scan and document reading): the key is in Oumayma's `.env.local` and is accepted, but the Anthropic account has no credit yet (every call answers "credit balance is too low"), so it was postponed (2026-12-21). Ready to run once there is credit: five invented prescriptions in handwriting fonts (clear, messy, crossed out and smudged, an instruction written to the AI, a shopping list) and an invented lab report. Then commit the images, the script and the results together. Already seen: without the AI, the scan and the reading answer the French "n’est pas disponible" message, and nothing breaks. Also test `main` in the browser on your own computer.

   Also open: `feature/premium-design` (the new look) waits for Youssef's review.

*Rules to keep*
5. **Don't run `npm run db:deploy` on a feature branch before its PR is merged.** The database is shared: Youssef's `npm run db:migrate` would then find a migration he doesn't have and offer a reset (which deletes everything).
6. After pulling `main`: `npm install`. Every migration up to #43 is on Neon (2026-12-20).

*Day 8–9*
7. The report: the outline is in `documentation/report.md` (2026-12-19). Proposed for you: sections 7, 8, 9 and 11, and your features in 5; 6 and 13 to 15 are for both. Say in the review if you want another split, the dates or the demo changed.

**Khalil (`khalilsaddem4-hash`):** new to the project, so start small and in this order. Do the work yourself, from your own account: you may have to explain it to the professor. Claude: explain each step, and let Khalil make the choices.

*Work from a fork.* You can read the repository but not push to it, so your branches live in your own copy:
1. Once: on https://github.com/jlassiyoussef900/carelink click **Fork** (owner: `khalilsaddem4-hash`, keep "Copy the main branch only" ticked). Then clone **your fork**, not the original: `git clone https://github.com/khalilsaddem4-hash/carelink.git && cd carelink`, and add the original as `upstream`: `git remote add upstream https://github.com/jlassiyoussef900/carelink.git`. Check with `git remote -v`: `origin` is your fork, `upstream` is the original.
2. Before each task, bring your `main` up to date with the original: `git checkout main && git pull upstream main && git push origin main`. Then `git checkout -b <branch>`.
3. Push the branch to your fork: `git push -u origin <branch>`. Open the pull request **into `jlassiyoussef900/carelink`, base `main`** (GitHub offers it after the push, or `gh pr create --repo jlassiyoussef900/carelink --base main`). Tick "Allow edits by maintainers", so Youssef or Oumayma can fix a small thing.
4. If the review asks for changes, commit on the same branch and `git push` again: the pull request updates itself. If `main` moved meanwhile: `git pull upstream main` on your branch, fix any conflict, push.

*Before starting:* follow "First-time setup", but clone your fork as in step 1 above. Youssef invited you to the Neon organization as `member` on 2026-12-21: accept the email, then do the Neon steps of "Oumayma's access" in "Database (Neon)" (`neon login`, then `neon init`); until then, set up your fork and read docs 03 and 11 to know the app. For each task: step 2 above. Never reuse a branch that is already merged, and don't open a pull request to bring `main` into an old branch.

Khalil works with **GitHub Copilot** (rewritten for it by Youssef on 2026-12-21). Give Copilot this file and the task you are doing, and read every change it makes before you commit: you must be able to explain each line to the professor.

**Rules for Copilot (every task):**
- Change **only the files the task lists**. Never touch `apps/api`, `apps/api/prisma` (schema and migrations), `package.json`, `package-lock.json`, any `.env*` file, or the files of a task not yours. If the task seems to need another file, stop and ask Youssef or Oumayma on the PR.
- **No database command.** Never run `npm run db:migrate`, `db:deploy` or `db:seed`: the database is shared, and a wrong command can delete everyone's data. Never accept a reset.
- **No new npm package.** Use what is already there: React, Next.js, Tailwind, and the classes of `apps/web/src/lib/doctor-theme.ts` (`card`, `muted`, `link`, `secondaryButton`, `waitNotice`, ...) for the look.
- **Language:** what the user sees is in French, with no full stop at the end of a short message, and the French quotes « » for a label. Code, comments, commits, the pull request and the docs are in English.
- **Accessibility:** a loading text has `role="status"`; a button stays a `<button type="button">`; buttons and links are at least 44 px high (`min-h-11`); don't rely on colour alone.
- **Before each push:** `npm run build -w web` and `npm run lint -w web` must pass. Then check the page in the browser at full width and at 390 px wide (phone), with no sideways scrolling.
- **Commits:** small, from your own account, like `feat: ...`, `fix: ...`, `docs: ...`. Open the pull request with the template; tick a box only if you really did it. Youssef or Oumayma reviews and merges, never you.
- **Building stops on the evening of 22 December.** Task 2 must be merged by then; after that, only tests and docs.

1. ~~`feature/not-found-page`~~ **done before you started**: the French page for a wrong address (`apps/web/src/app/not-found.tsx`) was built by Youssef in `feature/logo-and-not-found`. Nothing to do.

2. **`feature/cnam-deadline` (row 20, by the evening of 22 December).** In "Mes dépenses" (`/patient/expenses`), an expense whose reimbursement is « À envoyer » shows the last day to send it to the CNAM: the day of care plus 60 days. Design: part D of `documentation/specs/2026-12-20-tunisian-needs-design.md`. Web only, no API change, no migration.
   - **New file `apps/web/src/app/patient/expenses/cnam.ts`:** `export const CNAM_DAYS = 60;` (the only place the number appears) and `export function cnamDeadline(spentOn: string): string`, which takes a day `YYYY-MM-DD` and returns the day `CNAM_DAYS` later, also `YYYY-MM-DD`. Count in UTC so the time zone can't move the day: `const d = new Date(spentOn + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + CNAM_DAYS); return d.toISOString().slice(0, 10);`. Check by hand: `2026-12-01` gives `2027-01-30`; `2026-11-15` gives `2027-01-14`.
   - **Change `apps/web/src/app/patient/expenses/my-expenses.tsx`**, only in the card of one expense (the `<article>`), just under the line with the status badge: if `expense.status === "to_send"`, a line « À envoyer à la CNAM avant le {date} », the date written with `dayText` (already imported there). If that day is before today (`today()` from `@/app/doctor/calendar/dates`, which gives today in Tunis as `YYYY-MM-DD`; two such strings compare correctly with `<`), say instead « Le délai de 60 jours est passé depuis le {date} », in the same place. Nothing at all for the other statuses. Use the `muted` class and `text-sm`, like the line next to it.
   - **Check before the pull request:** the 60 days with an official CNAM source (cnam.nat.tn); put the link and the date you read it in the pull request. If the source says another number, change only `CNAM_DAYS` and tell Youssef.
   - **Test** (needs the database: log in as Sami, doc 06): an expense « À envoyer » shows the date, an old one shows « est passé », one marked « Envoyé » or « Remboursé » shows nothing; then build, lint, and the phone width.
   - **Docs:** one line in `documentation/11-ui-ux.md` under "Mes dépenses", and row 20 of the plan table: owner Khalil, `in review`.

3. ~~`fix/calendar-week-loading`~~ **done by Oumayma** in #69 (merged on 2026-12-21). Nothing to do; #71 is closed.

**Decided by Youssef and Oumayma on 2026-12-21:** #70 is merged once Oumayma approves it. #73 must be redone by hand (the 8 points of Youssef's review) by **22 December, 20:00**, or it is closed. No other task after these two.

4. **`docs/manual-tests` (by 22 December, 20:00).** Use the app as a new user, with the demo accounts (doc 06), as a visitor, a patient, a doctor, a secretary, a pharmacist, a laboratory and the admin. Write `documentation/14-manual-tests.md`: one table per role, with what you did, what you expected, what happened, the date and the browser. Write only what you really tried, not what Copilot imagines. Open one GitHub issue for each problem, with the steps and a screenshot. Don't fix them on this branch.

The report and the use cases (doc 05) are written by Youssef and Oumayma only (decided by Youssef on 2026-12-21). Your manual tests (task 4) are one of their sources.

Whoever finishes a task: move it to `done` in the plan table, rewrite this NEXT TASKS section for your own person, and add a session log entry.

## What CareLink is

A Tunisia-first healthcare appointment platform: patients find verified doctors and book appointments; doctors and secretaries manage schedules, check-in and waiting lists; an admin verifies doctors.
The full long-term vision is in [`documentation/00-master-brief.md`](documentation/00-master-brief.md). **That brief was written for a solo founder over 12 months.** We first built the MVP below; since 2026-12-17 we aim at the final product (see Open decisions, "Scope"), one agreed part at a time. Where the brief and this file disagree on scope or process, this file wins.

## Stack

| Part | Tech | Folder |
|---|---|---|
| Backend API | NestJS 12 + TypeScript (ESM, Vitest, oxlint) | `apps/api` (port 4000, prefix `/api`) |
| Web | Next.js + React + Tailwind | `apps/web` (port 3000) |
| Database | Hosted PostgreSQL on **Neon**, via Prisma | `neon.ts`, schema in `apps/api/prisma` |
| Mobile (optional extra) | React Native + Expo | `apps/mobile` (day 8, only if time) |

npm workspaces from the repo root. Useful commands (run in repo root):

```
npm install          # install everything
npm run dev:api      # API on http://localhost:4000/api
npm run dev:web      # web on http://localhost:3000
npm run build        # build both apps
npm test             # API tests (no database needed)
npm run db:deploy    # apply migrations to the database
npm run db:seed      # add fake demo data (safe to repeat)
npm run db:migrate   # create a migration after editing schema.prisma
```

Database: hosted **Neon** PostgreSQL, see "Database (Neon)" below. (`docker-compose.yml` is only an offline fallback.)

Framework notes: `apps/api/AGENTS.md` and `apps/web/AGENTS.md` were generated by NestJS/Next.js. These versions are newer than most AI training data, so check them before writing framework code.

## First-time setup (new machine)

1. Accept the GitHub invite (Oumayma: https://github.com/jlassiyoussef900/carelink/invitations).
2. `git clone https://github.com/jlassiyoussef900/carelink.git && cd carelink`
3. Set your git identity to **your own** account so commits are credited to you:
   `git config user.name "<your name>"` and `git config user.email "<email linked to your GitHub>"`.
4. `npm install` in the repo root.
5. Connect to Neon (steps in "Database (Neon)" below). This writes `DATABASE_URL` into the root `.env.local`.
6. Add the other values from `.env.example` (`JWT_SECRET`, `PORT`, `WEB_ORIGIN`) to the root `.env.local`, and `NEXT_PUBLIC_API_URL` to `apps/web/.env.local`. `JWT_SECRET` must be at least 32 characters, or the API won't start. Generate one with `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"`.
7. `npm run db:deploy`, then `npm run dev:api` and `npm run dev:web`.

## Database (Neon)

- Hosted PostgreSQL 18 on **Neon**: org `org-bitter-frog-13673567`, project `damp-breeze-16434846`, database `neondb`. Console: https://console.neon.tech/app/projects/damp-breeze-16434846/
- The repo was linked with `neon init`, which created `neon.ts` (Neon config, committed) and `.neon` (local link file, git-ignored).
- **The connection string lives in the root `.env.local`** (git-ignored): `DATABASE_URL` (pooled, for the app) and `DATABASE_URL_UNPOOLED` (direct, use for Prisma migrations). Never commit it, and never paste it into chat or docs.
- The API (`app.module.ts`), Prisma (`prisma.config.ts`) and the e2e tests all read the root `.env.local`. There is no `apps/api/.env`.
- **Oumayma's access:** Youssef invited her to the Neon organization as `member` (2026-12-15). She accepts the email invitation, then on her machine: `npm i -g neon@latest`, `neon login`, and in the repo root `neon init -y --agent claude-code --org-id org-bitter-frog-13673567 --project-id damp-breeze-16434846`. That writes her own `.env.local`.
- We both use the Neon **default branch**. Neon branches created with `neon checkout <name> --create` auto-expire after 7 days (see `neon.ts`), so use them only for throwaway experiments.
- Only one person changes the schema at a time (migrations go through PRs). Fake data only.
- **Claude tooling:** `neon init --agent claude-code` installs the Neon plugin for Claude Code (user-level). It contains the Neon skills (`neon`, `neon-postgres`, ...) and the Neon MCP server (`https://mcp.neon.tech/mcp`). After installing, type `/mcp` → **neon** → sign in. Don't also run `neon mcp` / `neon skills`, because the plugin already covers them. Prefer the Neon CLI; the MCP server is a fallback. Never run destructive Neon actions (delete branch/project/database, reset) without the person asking.
- `prisma migrate` uses `DATABASE_URL_UNPOOLED`; the app uses `DATABASE_URL` (pooled). Already configured.
- **Never accept a database reset** when `npm run db:migrate` offers one: it deletes everything for both of us. To get the other person's migrations, use `npm run db:deploy`.
- Stay on **Prisma 7**. npm's `latest` is an 8.0 release candidate, so always write `prisma@7`.

## Session routine (every time Claude is opened)

1. `git checkout main && git pull`.
2. Read this file, especially **NEXT TASKS**, **Blockers / requests** and the latest session log entry.
3. Check open PRs (`gh pr list`). If the other person is waiting for a review, do the review first.
4. Create the task branch from `main`, or continue it: `git checkout <branch> && git merge main`.
5. Work in small commits. Run `npm run build` and `npm test` before pushing.
6. At the end of the session, even if not finished: update the plan status, **NEXT TASKS**, and add a session log entry (where you stopped, what's next), commit and push the branch.
7. When the feature is complete: open a PR with the template and ask the other person to review.

## Definition of done (a feature is done when)

- Requirements of the task are covered.
- Backend: DTO validation, authorization (role **and** ownership checks), clear error responses, database constraints where needed.
- Frontend: loading, empty, success and error states.
- Tests for important business rules (e.g. no double-booking, status transitions, who can access what).
- `npm run build` and `npm test` pass.
- Docs updated in `documentation/` (requirements, API endpoints, design notes) and a decision log entry if something was decided.
- No secrets, no `.env`, only fake data.
- Manually tested in the browser.
- PR reviewed and merged by another teammate.

## Task dependencies

| Task | Needs first |
|---|---|
| `feature/auth` | `feature/database-schema` (User, Role models) |
| `feature/doctor-profiles` | `feature/database-schema` |
| `feature/doctor-search` | `feature/doctor-profiles` |
| `feature/availability` | `feature/doctor-profiles` |
| `feature/booking` | `feature/auth`, `feature/availability` |
| `feature/appointment-lifecycle` | `feature/booking` (agree on the Appointment model early) |
| `feature/patient-dashboard`, `feature/doctor-dashboard` | booking + lifecycle |
| `feature/admin`, `feature/secretary` | auth + lifecycle |

If you're blocked, write it in "Blockers / requests" and work on docs or UI for your next task meanwhile.

## Open decisions

| Decision | Options | Status |
|---|---|---|
| Database | Hosted Neon PostgreSQL (project `damp-breeze-16434846`) | **Decided 2026-12-15** |
| Booking model | Request-and-confirm (doctor confirms) vs instant | Proposed: request-and-confirm |
| Sign-up | Email vs phone | Proposed: email + password (no SMS provider needed) |
| Scope | MVP only vs the final product of the master brief | **Decided 2026-12-17 (Youssef):** the final product, everything by 24 December, in the order of "Final product plan"; what doesn't fit becomes a future feature. #13 (medicines) and #14 (prescription scan) go in |

## Team rules (everyone, and every Claude)

1. **Never commit directly to `main`.** One branch per feature: `feature/<name>`, created from an up-to-date `main`.
2. Open a **pull request** when done. **Another teammate reviews and merges.** This is how the professor sees the work of each of us.
3. Each person commits **from their own GitHub account**. Small, clear commits (`feat: ...`, `fix: ...`, `docs: ...`, `test: ...`).
4. Only work on features assigned to *your* person below. If you need something from the other side, write it under "Blockers / requests" instead of building it.
5. Every PR updates: this file (status table + session log) and the related doc in `documentation/`.
6. **Fake data only.** No real patient information, no secrets, no `.env` files in git.
7. Build the rows of "Final product plan" in order. Other ideas go under "Ideas for later".
8. Before starting work, follow the **Session routine** above.

## MVP scope (built first; since 2026-12-17 we go beyond it)

- **Patient:** register/login, search doctors (name, specialty, city), doctor profile, book a slot, my appointments, cancel.
- **Doctor:** profile, availability, confirm/reject requests, today's appointments.
- **Secretary:** manage appointments, check-in, waiting list.
- **Admin:** verify doctors, manage users, specialties and cities.
- **Medicines (agreed on 2026-12-17):** search a medicine, see its stock (invented data), find the same molecule under another brand. Then, if there is time, scan a prescription with AI.
- **Not built yet:** everything in "Final product plan" below.

## Design patterns we use (document these!)

| Pattern | Where |
|---|---|
| Modular monolith | One NestJS app split into modules (auth, users, doctors, appointments...) |
| Data mapper | Prisma, called from the services (no extra repository classes) |
| Dependency injection | NestJS providers |
| State machine | Appointment status: pending → confirmed → checked_in → in_progress → completed (or cancelled / no_show / rescheduled) |
| Guard | Login and role checks before a route runs. Ownership is checked in each service |
| Observer (events) | Notifications triggered by appointment events |
| DTO + validation | Request validation on every endpoint, with Zod: `@Body({ schema })`. Example: `apps/api/src/doctors/doctors.schemas.ts` |

## Plan and status

Status: `todo` / `in progress` / `in review` / `done`

| Day | Branch | Owner | Status |
|---|---|---|---|
| 1 | `main` (initial setup: skeleton, CLAUDE.md, docs) | Youssef | done |
| 1 | `feature/database-schema` (Prisma schema + fake seed data) | Oumayma | done |
| 2 | `feature/auth` (register, login, JWT, roles) | Youssef | done |
| 2 | `feature/doctor-profiles` (profiles, specialties, cities) | Oumayma | done |
| 3 | `feature/doctor-search` (search API + page) | Youssef | done |
| 3 | `feature/availability` (schedule + free slots) | Oumayma | done |
| 4 | `feature/booking` (transactional, no double-booking) | Youssef | done |
| 4 | `feature/appointment-lifecycle` (status state machine) | Oumayma | done |
| 5 | `feature/patient-dashboard` (my appointments, cancel) | Youssef | done |
| 5 | `feature/doctor-dashboard` (today, confirm/reject) | Oumayma | done |
| 5 | `feature/doctor-pages-design` (new look and accessibility of the doctor pages) | Oumayma | done |
| 6 | `feature/admin` (verify doctors, manage users) | Youssef | done |
| 6 | `feature/secretary` (check-in, waiting list, notifications) | Oumayma | done |
| 6 | `feature/medicines` (medicine search, stock, other brands) | Oumayma | done |
| 6 | `feature/prescription-scan` (AI reads a photo of a prescription) | Oumayma | done |
| 7 | `feature/home-page` (new home page with searches, footer on every page) | Youssef | done |
| 7 | `feature/logo-and-not-found` (logo, icons, French page for a wrong address) | Youssef | done |
| 7 | `feature/patient-home` (patient home page, with a warm colour) | Youssef | done |
| 7 | `feature/navigation` (patient pages grouped in the menu, menu button on phones) | Youssef | done |
| 7 | `feature/search-style`, `waiting-room-style`, `record-style`, `doctor-style` (the new look inside the app) | Youssef | done |
| 7 | `docs/readme` (README with screenshots) | Youssef | done |
| 7 | `feature/small-design-changes` (profile photo in the header, photos of the forms of medicines) | Youssef | done |
| 7 | `feature/premium-design` (new look of the whole web app, with illustrations and motion) | Oumayma | in review |
| 7 | `fix/*` (testing and bug fixing) | Both | in progress |
| 7 | `feature/not-found-page` (French page for a wrong address) | Youssef (in `feature/logo-and-not-found`) | done |
| 7 | `fix/calendar-week-loading` (no old week while the next loads, from the #66 review) | Oumayma (#69) | done |
| 7 | `docs/manual-tests` (the whole app tested by hand, issues, small fixes) | Khalil | todo |
| 8 | `docs/use-cases` (doc 05, section 6 of the report) | Youssef and Oumayma | todo |
| 8 | `feature/mobile` (optional Expo app) | Youssef | todo |
| 8 | `docs/architecture` (architecture, patterns, diagrams) | Oumayma | done |
| 9 | `docs/report` (final report + demo) | Both | in progress |

## Final product plan (18 to 24 December)

Decided on 2026-12-17 (Youssef): we build **everything** in the master brief (sections 5, 6 and 17) by 24 December. The list is ordered from the most necessary to the least, so whatever is unfinished on the 24th is the least necessary; it then goes to "Future features" below and in the report, with the reason. Owners follow who built the related part. To change an owner or the order, agree on it first (both), then edit this table.

Rules for all of it: fake data only; health data is seen only by the patient and the people they allow, and every access to it is checked in the service (role **and** ownership); anything read by AI is marked as such and checked by the user; nothing diagnoses, prescribes or changes a dose.

**Dates** (new deadline, 31 December; proposed by Youssef's Claude on 2026-12-23, to agree by both): build until the evening of **28 December**; **29 and 30 December** testing, fixes and rehearsals; **31 December** report and demo.

### Group 1: core (first)

**Oumayma's order** (agreed 2026-12-18): `feature/treatments`, `feature/pharmacies`, `feature/waiting-room`, `feature/reminders`; then `feature/documents` and `feature/doctor-calendar` if time is left. The medicine chain (medicines, scan, treatments, pharmacies) is what makes CareLink different, so it comes first.

| # | Branch | What (brief section) | Owner | Status |
|---|---|---|---|---|
| 1 | `feature/rescheduling` | Patient or secretary moves an appointment; the old one becomes `rescheduled` (5.1, 5.3; the database is ready) | Youssef | done |
| 2 | `feature/reminders` | Appointment reminders, and a notice to the doctor's other patients when a slot is freed (5.1) | Oumayma | done |
| 3 | `feature/medical-record` | Patient's health profile: conditions, allergies, vaccinations, consultations, with source and date; patient-entered vs doctor-written; one timeline (5.1, 6.1) | Youssef | done |
| 4 | `feature/documents` | Upload PDFs and photos, categories, share one with a doctor; text read by AI marked as such (5.1, 6.3) | Oumayma | done |
| 5 | `feature/treatments` | Medicines from the doctor's instructions, intake reminders, taken / missed, refill reminders; links to the medicines of #13 (5.1, 6.4) | Oumayma | done |
| 6 | `feature/doctor-calendar` | Week calendar, days off and leave, patient list with the minimum information, consultation notes and follow-ups (5.2) | Oumayma | done |
| 7 | `feature/family` | Dependent profiles (children, parents), guardians and caregivers with limited, revocable access (5.1) | Youssef | done |
| 8 | `feature/pharmacies` | Pharmacy search, hours, on-duty pharmacies; a pharmacy account that updates the medicine stock (5.1, 5.5) | Oumayma | done |
| 9 | `feature/waiting-room` | Queue position and an estimated waiting time (labelled as an estimate), notice when the turn comes (5.3, 6.2) | Oumayma | done |
| 10 | `feature/account` | Password reset (emails shown in a dev outbox, no real sending), profile picture, account deletion (5.1) | Youssef | done |
| 11 | `feature/search-filters` | Search by language, consultation type and availability, next free slot in the results (5.1) | Youssef | done |

### Group 2: only if time is left

Agreed on 2026-12-18 (Oumayma): group 2 starts only once group 1 is merged. What isn't built goes to "Future features" in the report.


| # | Branch | What (brief section) | Owner | Status |
|---|---|---|---|---|
| 12 | `feature/admin-insights` | Admin statistics and the audit log on a page (5.7). Without abuse reports: future feature | Youssef | done |
| 13 | `feature/clinics` | Clinic and hospital accounts: profile, doctors, departments, staff (5.4) | Youssef | done |
| 14 | `feature/labs` | Lab accounts: services, upload a result to a patient, audit trail (5.6) | Oumayma | done |
| 15 | `feature/expenses` | Health expenses: invoices, manual claim tracking, no CNAM link (6.6) | Youssef | done |
| 16 | `feature/i18n` | French everywhere and Arabic (right to left) (5.1) | Both | todo |
| 17 | `feature/multi-doctor-calendar` | Secretary's calendar for several doctors (5.3) | Oumayma | done |
| 18 | `feature/stock-alerts` | "Tell me when it's back": one notice when a missing medicine is in a pharmacy again (idea of #29, design in #60) | Oumayma | done |
| 19 | `feature/emergency-page` | Public "Urgence" page: 190, 198, 197 and the warning signs, no diagnosis (part B of #62) | Oumayma | done |
| 20 | `feature/cnam-deadline` | "À envoyer à la CNAM avant le …" in "Mes dépenses", without a notice, only if there is time (part D of #62) | Khalil | in review |
| 20 | `feature/cnam-deadline` | "À envoyer à la CNAM avant le …" in "Mes dépenses", without a notice, only if there is time (part D of #62) | Khalil | todo |

### Future features (unless time is left)

Telemedicine, online payments, CNAM, FHIR data exchange, phone sign-up with SMS codes, the health assistant (AI), biometric unlock, a map of doctors, WhatsApp alerts and blood donation (parts A and C of #62, designed in `documentation/specs/2026-12-20-tunisian-needs-design.md`). They need outside services, real partners or careful medical-safety work; the brief itself puts most of them last, "after validation".

## Documentation and report

- `documentation/` holds the docs (see its README for who writes what). Each person documents their own features.
- The **final report** (`documentation/report.md`) explains the idea, who it benefits and how it's used, and collects all documentation and design content. It's written on days 8–9.

## Blockers / requests between us

- ~~For `feature/auth`: make the doctor profile routes work with login~~ **done in `feature/auth`.** A global `SessionGuard` sets `request.user` (the full user, which includes `id` and `roles`) whenever a valid token is sent, so `@CurrentUser('doctor')` works unchanged. `apps/web/src/lib/api.ts` sends the login cookie; your `api()` helper still works. How to protect new routes: `documentation/09-api-specification.md`, "Protecting a route".
- **For every new patient route (both), from `feature/family`:** a family member can use it only with `@ActsFor('appointments' | 'treatments' | 'record')`; without it, the header `X-Patient-Id` gets 400. In the service, `user` is the patient; use `@Actor()` for who is really logged in (audit, author). On the web, use `usePatientApi()` or `useApi()` inside `<ForPerson>`. See "Acting for a family member" in doc 09. Documents aren't open to family members yet.
- **`users.email` can be null** since `feature/family`: a child has no login.
- ~~To agree (both): one validation style~~ **done in `fix/french-and-accessibility`:** every route uses Zod, class-validator is removed. After pulling: `npm install`.
- **For `feature/availability` and later:** doctors register with the `doctor` role but no `DoctorProfile`. `GET /api/auth/me` returns `hasDoctorProfile: false` until they save `/doctor/profile`. The `/account` page links them there. On the web side use `useAuth()` and `<RequireAuth roles={['doctor']}>`.
- ~~For `feature/availability` (idea): the next free slot in the search results~~ **done in `feature/search-filters`.**
- **For `feature/booking` and `feature/appointment-lifecycle`:** the database refuses overlapping accepted appointments. Catch it with `isOverlapError()` from `apps/api/src/prisma/errors.ts` and answer 409; it is tested.
- ~~Accessibility of the shared pages (Youssef)~~ **done in `fix/french-and-accessibility`.**
- **One language and one look:** Youssef decided on 2026-12-19: French everywhere and the look of `doctor-theme.ts` on every page, without a dark mode. Built in `fix/french-and-accessibility`; Oumayma, say so in the review if you disagree.
- ~~How a secretary is linked to doctors~~ **agreed on 2026-12-17 (PR #11):** table `doctor_secretaries`, filled by the doctor at `/doctor/secretaries`.
- ~~For `feature/admin`: let the admin create secretary accounts~~ **done in `feature/admin`** (`/admin`, "Créer un compte secrétaire").
- ~~For the shared header (Youssef): a link to `/notifications` with the unread count~~ **done in `fix/french-and-accessibility`.**
- ~~For `feature/doctor-dashboard`, proposed by Youssef: close the other requests for a slot once one is confirmed~~ **done in #8.**
- ~~To decide (both): #13 (medicines) and #14 (AI prescription scan)~~ **decided on 2026-12-17 by Youssef: both go in**, and we go beyond the MVP. Both are merged.
- **For row 6, `feature/doctor-calendar` (Oumayma), from `feature/medical-record`:** the consultation summary the patient may read is already in the medical record (`medical_entries` with `kind = 'consultation'`, linked to the appointment, with an optional `followUpOn` date). A doctor writes it from "Mes patients" once the appointment is `completed`, only if the patient shared their record with them. Row 6 keeps the doctor's **private** notes and the follow-up list; it can show or reuse that summary (`GET /api/doctors/me/patients/:patientId/record`), but please don't make a second table for it. Your patient list can also link to "Mes patients" (`/doctor/patients`).
- ~~Flaky e2e tests~~ **fixed in #30** (2026-12-19): the doctor search leaves out a doctor deleted meanwhile, and 4 test files run at a time. See `documentation/12-testing.md`.

## Ideas for later (not MVP)

- Access + refresh tokens with revocation (logout everywhere).
- Email verification (password reset is done in `feature/account`).
- Arabic UI (every page is in French).
- Mobile login that returns the token in the body.

## Session log (newest first)

Each entry: date, person, branch, what was done, **where we stopped**, **next step**.

### 2026-12-31, Oumayma, `docs/report-final`
- Done: the report made final for hand-in. Removed the outline parts (the note at the top, the status table, the *Writer* and *Source* lines, "count again", the two notes left in sections 14 and 15, and "Before we hand it in"); added the authors line; updated the figures of section 13 (257 commits without merges: 149 by Youssef, 101 by Oumayma, 7 by Khalil; 71 merged pull requests, before this one), the dates (built from 15 to 31 December; the 31st is a Thursday) and the AI row of section 14 (the real test was not run: no credit). The other figures (39 tables, 17 migrations, 136 routes, 48 pages, 164 unit and 382 API tests) were checked against the code and are right. Made `documentation/CareLink-final-report.pdf` (36 pages, A4) from the Markdown in headless Chrome, with the 8 diagrams drawn and all 14 pictures.
- Checked: `main` (with #77) is the code tested on 28 December: build, lint, 164 unit and 382 e2e tests. The demo was not rehearsed a second time, and not everyone has read the whole report.
- Later the same evening, asked by Oumayma: **the new look (#78) is what we show.** `feature/premium-design` merged into this branch; the 16 pictures of the report and the README and the 23 of the demo script taken again with the new look (real Fraunces and Figtree, demo data of 31 December, the demo steps run again for the demo pictures); section 11 describes the new look, with the Figma AI illustrations also in section 13; the PDF made again.
- Next: **Youssef** reviews and merges **#78 first, then this one**. Before the demo: `npm run db:deploy` (clinics) and `npm run db:seed` on the shared database.

### 2026-12-26, Oumayma, `feature/premium-design`
- Done: a new look for the whole web app, asked for by Oumayma. Fraunces and Figtree, a new logo and browser icons, a floating header, a new home page (tiles for each part of the app, the three steps with a drawing that changes), a title card on the four searches and the patient home, a new sign-in panel, notices grouped by day with filters, drawings of the forms of medicines instead of the Wikimedia photos. Eleven illustrations generated with Figma AI (`lib/art.ts`). Motion with GSAP and Lenis, off for people who ask for less motion. Web only: no API change, no migration. Doc 11.
- **New packages in `apps/web`:** `gsap`, `@gsap/react` and `lenis`. Run `npm install` after pulling.
- **With #77 (clinics):** #77 was merged first (2026-12-28, reviewed by Oumayma); `main` merged in here, with the two conflicts solved: the new home keeps its tiles and gets a link to `/clinics`, and the clinic notices have a title and their link in the new list.
- The pictures in the README, the report and the demo script still show the old look.
- Checked: see the pull request.
- Stopped at: ready for review.
- Next: **Youssef** reviews. **Both** decide whether the pictures of the report and the demo are taken again.

### 2026-12-23, Youssef, `feature/clinics`
- Decided by Youssef: the deadline is now **31 December**; clinics are built, Arabic is not. New dates in "Final product plan" are a proposal, to agree by both.
- Done: row 13. Role `clinic`; tables `clinics`, `clinic_staff`, `clinic_departments`, `clinic_doctors` (migration `20261223180000_clinics`, only additions). Public `/clinics` and `/clinics/[id]`; `/clinic` (page, departments, doctors, invitations, totals of the week); `/doctor/clinic` (accept, refuse, leave); `/admin/clinics`. **A clinic never sees an appointment or a patient, only totals.** A doctor belongs to one clinic at a time (a rule of the database). Booking, secretaries and the demo steps don't change. Demo: Clinique Démo Les Jasmins (`clinique@carelink.test`), Dr Amira in it, Dr Karim invited. Spec and plan in `documentation`; docs 03, 06, 07, 09, 11 to 13 and the report (its figures counted again, except commits and pull requests).
- Checked: build, lint, 164 unit and 382 e2e tests (11 new) on two temporary Neon branches (`test-clinics`, `test-clinics-2`, expire 30 December), the demo data twice, and in headless Chrome as visitor, clinic, Dr Karim and admin: every action, axe at 1280, 390 and 320 px, widths also at 1024 px.
- Seen: two full test runs in halves lost a test process, no test failed; in quarters nothing was lost (doc 12).
- Also: Khalil's #73 answers the 8 points and was pushed before the time; one correction to ask: `30 000,000 DT` is thirty thousand dinars, not a format problem.
- Stopped at: waiting for Oumayma's review. **The migration is not on the shared database.** Not tried by hand by Youssef yet.
- Next: **Oumayma** reviews. **Youssef** reviews #73, tries the clinics by hand, then the last figures and the PDF.

### 2026-12-21 (evening), Youssef, `docs/session-dec21-end`
- Done: the demo rehearsed on a temporary Neon branch (`demo-rehearsal`, then `demo-shots`, both expire 25 December), every button clicked in a browser: all 11 steps work (step 9, the AI scan, skipped). Demo script and 23 pictures added in #74. Leftovers of hand testing removed by Youssef from the shared database (photos of Sami and the lab, the "peau" allergy, two uploaded PDFs; `youssef@secret.com` suspended). Draft PDF of the report made (look approved). #74, #75 and #70 merged by Oumayma; both "What we learned" written.
- Found in the rehearsal: logins are limited to 5 a minute and the demo uses 8 accounts (log in to each before starting); confirming one of two requests opens the browser's OK box; after 10:00 step 6 needs two requests for the next day; the booking box opens under the last day of times (scroll down).
- Stopped at: the report text is complete; nothing of Youssef's is open.
- Next: **Oumayma** opens her last small changes, **Youssef** reviews them. **Both** rehearse the demo. **Khalil**: #73 by 22 December, 20:00.

### 2026-12-21, Youssef, `docs/report-youssef`
- Done: report sections 2 (the idea), 3 (who it helps), 4 (existing solutions), 10 (security and privacy, with a table of the other quality goals) and 12 (tests), and Youssef's features in section 5, with three new screenshots (`family.png`, `expenses.png`, `admin-insights.png`). Oumayma's features in section 5 are marked in italics, with what to write. Doc 02 (competitors) written: the public pages of Med.tn, DabaDoc, TabibNet and Tobba read on 2026-12-21; ApothiCare didn't load. Doc 12: the last test run (164 unit, 371 e2e).
- Note: the leftovers of hand testing on the shared database were removed by Youssef on 2026-12-21 (Sami's and the lab's photos, the "peau" allergy, two uploaded PDFs in Sami's documents; `youssef@secret.com` suspended). `npm run db:seed` doesn't remove such data: check before the demo.
- Also: reviewed #69 (approved, merged), #72 (approved, `main` merged in, merged: the CNAM 60 days now cited from the CNAM's page in section 14), #70 (approved; Oumayma's old request still blocks it) and #73 (changes requested: the rows must be things Khalil really did in the app). `main` merged into this branch: section 5 keeps Oumayma's layout, with Youssef's paragraphs in her "Youssef" slots.
- Later: sections 6 (three stories: Ines sees a doctor, Sami helps Lina, Sami finds his medicine), 13 (team, process, the lab review that found a race, five decisions, how we used AI: declared honestly, every PR and most commits say so), the summary (1) and a draft of the conclusion (15); docs 01, 04 and 05 written; the demo has the stock alert, the statistics and the Urgence page.
- Stopped at: PR #74 open, waiting for Oumayma's review. Only "What we learned" (section 15) is left to write, by each of us in our own words, then the numbers on the 23rd and the PDF on the 24th.
- Next: **Oumayma** reviews #74 (above all story 3 and section 13). **Both** write "What we learned", rehearse the demo on the 22nd or 23rd.

### 2026-12-21, Youssef, `docs/khalil-copilot-tasks`
- Done: Khalil's tasks rewritten for GitHub Copilot, which he uses: rules for every task (which files, no database command, no package, French only in the app, checks before a push) and step-by-step tasks. His first task was already on `main` (`not-found.tsx`). New: row 20 (`feature/cnam-deadline`) moves from Youssef to Khalil, and `fix/calendar-week-loading`, from the #66 review. Docs only.
- Stopped at: PR open, waiting for Oumayma's review.
- Also: decided by Youssef: the report and the use cases (doc 05) are written by Youssef and Oumayma only; Khalil's use-case task is removed.
- Later: after Oumayma's review, task 3 (the calendar fix) is removed: she did it in #69, merged on 2026-12-21, and Khalil's #71 is closed.
- Next: **Khalil**: #70 (CNAM date) is approved by Youssef and waits for Oumayma; #73 (manual tests) must be redone by hand (Youssef's review).

### 2026-12-21, Oumayma, `docs/report-oumayma`
- Done: first text of report sections 7 (architecture), 8 (design patterns), 9 (database) and 11 (interface and accessibility), from docs 06, 07, 08 and 11. Figures counted again on 21 December: 35 tables, 16 migrations, 120 API routes, 43 pages (after #66). The code in section 8 is copied from `transitions.ts`.
- Also: a second Claude session rebuilt the stock alerts without seeing that #64 was already merged; that copy was never pushed and is deleted. The waiting-room e2e tests fail between midnight and about 02:00 in Tunis on any branch (they put "today's" appointments up to 100 minutes in the past); run them again in the day.
- Not done: the scan with the real AI. The key is accepted, but the Anthropic account has no credit ("credit balance is too low"); the test is prepared and postponed. Without the AI, both features answer "n’est pas disponible" in French, as they should.
- Stopped at: PR open, documentation only. Diagrams and the picture are marked *Insert* in the text.
- Later: `main` merged in (#66, #67, #38); section 14 of the report no longer lists the secretary's calendar as not built.
- Later: the five diagrams of section 9 (every one of the 35 tables, by topic; doc 06 has the columns) and the before-and-after picture of section 11 (`documentation/images/report-dashboard-*.png`: Dr Amira's dashboard just before #10 and today, both built from git and run on a temporary Neon branch with the demo data of the same day). The posted PR is #72; #69 is kept and Khalil was asked to close #71 (comments on #68 and #71).
- Later: first text of report section 14 (limits, CareLink and the CNAM, group 2 not built, every future feature with what it needs, next steps by feature), from `CLAUDE.md`, the "Not built" part of each spec and docs 07 and 10. Reviewed #70 (CNAM date, Khalil): works, changes requested (« au plus tard le », `CNAM_DAYS` in both sentences, the CNAM source, the description).
- Later: Oumayma's features in report section 5, grouped as in the outline, with the rule numbers of doc 03 and three pictures with the demo data (waiting room, treatments, a medicine; `documentation/images/report-*.png`). Youssef's part of each group is marked *To write*.
- Next: **Youssef** reads sections 5, 7, 8, 9, 11 and 14 (#72), writes his part of 5, and reviews #69. **Oumayma**: the AI key test when there is credit.

### 2026-12-21, Oumayma, `fix/calendar-week-loading`
- Done: reviewed and merged #67 (`fix/hand-testing`). Then note 1 of Youssef's #66 review: while another week loads, "Calendrier du cabinet" shows "Chargement…" instead of the old week under the new title (the data is used only when `weekStart` is the Monday of the asked week, `mondayOf` in `doctor/calendar/dates.ts`). The week buttons now count the weeks themselves (`otherWeek`), so they stay usable while loading and the keyboard focus stays on them. Note 2 (the doctors shown are forgotten on reload) stays as it is, as agreed. No API change, no migration. Doc 11.
- Checked: web build and lint, and in headless Chrome as the demo secretary at 1280 and 390 px with a slowed API: "Chargement…" during the load, the right week after, the focus on "Semaine suivante", no sideways scrolling.
- Stopped at: PR open, waiting for Youssef.
- Next: **Youssef** reviews. **Oumayma** tries the AI with a real key, then the report.

### 2026-12-21, Youssef, `fix/hand-testing`
- Done: Youssef tried the whole app by hand on 2026-12-20 (offline, during a power cut), and fixed what he found. (1) A refused or failed booking says why. (2) A logout loads the app again, so the next person on the same browser can log in and finds nothing of the one before. (3) After a login each role starts on its own page (dashboard, desk, pharmacy, laboratory, administration; `afterLogin` in `lib/home-of.ts`), and the page asked for before opens if the account may see it. (4) The menu shows only the searches a role uses; the pages stay open to everyone. (5) Confirming a request says which other requests were refused. Web only, no API change, no migration. Doc 11.
- Checked: web build and lint, 164 unit tests. The e2e tests were not run again: the API didn't change.
- Stopped at: PR open, waiting for Oumayma's review.
- Later: reviewed #66 (371 e2e tests pass on a temporary Neon branch), approved and merged it; `main` merged in.
- Next: **Oumayma** reviews. **Youssef** writes his report sections.

### 2026-12-20 (night), Oumayma, `feature/multi-doctor-calendar`
- Done: row 17, no migration. `GET /secretary/calendar?week=` (`doctor-calendar/secretary-calendar.*`): the Monday-to-Sunday week of every doctor who added the secretary, with each doctor's hours, days off and appointments (time, patient name, status). A day off is only "Congé": the doctor's reason, the notes, the follow-ups and the record never reach a secretary (brief 5.3). Page `/secretary/calendar`, "Calendrier du cabinet" in the header: one block per doctor in each day, "Médecins affichés" to hide one, read-only; the actions stay on "Accueil du cabinet". Docs 03 (SE-7, SE-8), 09, 11 and 13.
- Checked: build, lint, 164 unit and 362 e2e tests (6 new) on a local PostgreSQL 16 database with the demo data, and in headless Chrome as the demo secretary (two doctors): weeks, hiding a doctor, axe with no violation, no sideways scrolling at 1280, 390 and 320 px.
- Stopped at: PR #66 open, waiting for Youssef's review.
- Later: #64 and #65 were merged by Youssef; `main` merged in (no code conflict).
- Later: reviewed and merged by Youssef (#66, 2026-12-21), with two small notes (the old week stays on screen while the next loads; the hidden doctors are forgotten on reload).
- Next: **Oumayma** tries the AI with a real key, then the report.

### 2026-12-20 (night), Oumayma, `feature/emergency-page`
- Done: row 19, part B of `documentation/specs/2026-12-20-tunisian-needs-design.md`. Public `/urgence`, with no API call: three `tel:` buttons, 190 (SAMU), 198 (Protection civile), 197 (Police); the warning signs with "Appelez le 190 ou allez aux urgences les plus proches"; "CareLink ne remplace pas les urgences". Links in the footer of every page and in "Accès rapide" on `/patient`. No API change, no migration. Docs 03, 11 and 13.
- Checked: web build and lint; in headless Chrome at 1280, 390 and 320 px with axe and the keyboard, and the three `tel:` links.
- Stopped at: PR open, independent of #64. **Each number is checked by hand by Oumayma before the merge** (sources in the PR).
- Later: #64 (stock alerts) was merged by Youssef; `main` merged in.
- Next: **Youssef** reviews this one. **Oumayma**: `feature/multi-doctor-calendar` (row 17) if time is left.

### 2026-12-20 (evening), Oumayma, `feature/stock-alerts`
- Done: reviewed and merged #63 (small design changes). Row 18, from the spec agreed in #60: table `stock_alerts`, notification type `stock_back` and `notifications.medicine_id` (migration `20261220180000_stock_alerts`, only additions). `GET`, `PUT` and `DELETE /stock-alerts/:medicineId`, for the patient only. `setStock` sends the notices in the same transaction with `DELETE ... RETURNING`, so two pharmacies at once send one notice. "Me prévenir quand il revient" on the medicine page when no pharmacy has it, "Médicaments attendus" on "Traitements", "Voir où le trouver" on the notice. Demo: no pharmacy has Salbudemo any more, and the seed deletes the demo patients' alerts and notices. Docs 03, 06, 07, 09, 10, 11 and 13.
- Checked: build, lint, 164 unit and 365 e2e tests (9 new, one with two pharmacies on real connections) on a local database, and the demo path in headless Chrome as visitor, Sami and the pharmacist, with axe at 1280, 390 and 320 px.
- Note: "Médicaments attendus" stays the logged-in patient's own list when "Pour qui ?" shows a relative, because alerts are not open to family members.
- Stopped at: PR open, waiting for Youssef. **The migration is not on the shared database.**
- Next: **Youssef** reviews; after the merge `npm run db:deploy` and `npm run db:seed`. **Oumayma**: `feature/emergency-page`.

### 2026-12-20 (evening), Youssef, `feature/small-design-changes`
- Done, as asked by Youssef: the profile photo in a circle next to the name (header, and the menu on phones); light shapes of medicines behind the green block of the home page; a small photo of the form (tablet, capsule, inhaler) next to each medicine in the lists. The photos are from Wikimedia Commons (CC BY-SA 3.0): **keep the credits under the list**. No API change, no migration, and `medicines/[id]/page.tsx` is not touched, for `feature/stock-alerts`. Doc 11.
- Also: answered #62 (the "Urgence" page: yes, after the stock alerts; the CNAM date: Youssef, if there is time; WhatsApp and blood donation: future features).
- Checked: web build, lint, and a headless browser with a stand-in for the API (home, medicines, header with and without a photo, axe, from 1440 down to 320 px). The API tests were not run again: nothing changed there.
- Building the API while `npm run dev:api` runs stops it ("ne répond pas" on every page): stop it first, or build only the web (`npm run build -w web`).
- Stopped at: PR open, waiting for Oumayma's review. Not tried with a real profile photo.
- Next: **Oumayma** reviews. **Youssef** goes on trying the app by hand, then the report.

### 2026-12-20, Youssef, the new design (#51 to #59) and `docs/after-design`
- Decided by Youssef: a calm look with warm touches (`warm` in `doctor-theme.ts`), used only for what needs someone now. **Only the app is in French; the repository, the documents and the report are in English.**
- Done: home page and footer; logo, icons and a French page for wrong addresses; patient home page `/patient`; menus in one row, with one button on phones (a new patient page is one line in `site-header.tsx`, a doctor page one line in `staff-nav.tsx`); doctor search, waiting room, medical record by year, doctor's dashboard with the current patient first (also the secretary's desk); README with screenshots. No API change, no migration. Doc 11.
- Also: #42 and #43 merged by Oumayma, then `npm run db:deploy` and `npm run db:seed` on the shared database. Design of the stock alerts in #60, agreed: Oumayma builds it, any pharmacy counts, and the button is "Me prévenir quand il revient".
- Checked on `main` after #59: build, lint, 164 unit and 356 e2e tests on a temporary Neon branch (`test-final-main`, expires 25 December). One full run lost two test processes (doc 12); the next one passed. In a headless browser with a stand-in for the API: the pages of the new design, with axe and the width down to 320 px.
- For width checks on phone sizes: compare `scrollWidth` with the width you set, not with `innerWidth`, which grows with the page, so the check can never fail.
- Stopped at: only older documentation PRs are open. The app was not tried on a real phone yet.
- Next: **Oumayma** builds `feature/stock-alerts` and tries the AI with a real key. **Youssef** tries the app by hand, then the report.

### 2026-12-19 (late night), Youssef, `feature/expenses`
- Done: row 15. Table `expenses` and the document category `invoice` (migration `20261220090000_expenses`, with checks). `GET`, `POST`, `PUT` and `DELETE /expenses`, for the patient only; page `/patient/expenses` ("Mes dépenses"): totals of the year, reimbursement followed by hand, "Pour qui ?" for the children of the family feature (Youssef's choice), invoice from "Mes documents". A child's profile with expenses can't be deleted; deleting the account deletes the expenses. Demo: four expenses and an invoice for Sami. Spec in `documentation/specs`; docs 03, 06, 09, 10, 11 and 13.
- Checked: build, lint, 164 unit and 356 e2e tests on a temporary Neon branch, the demo data twice, and in a headless browser (add, wrong values, change, filter, years, delete, service down, axe at 1280, 390 and 320 px).
- Stopped at: PR open, built on `fix/review-notes` (#42), waiting for Oumayma's review. **The migration is not on the shared database.**
- Next: **Oumayma** reviews #42, then this one; after the merge, `npm run db:deploy` and `npm run db:seed`. **Youssef** writes the first report sections.

### 2026-12-19 (late night), Youssef, `fix/review-notes`
- Done: reviewed and merged #39 (labs), then its migration and the demo data on the shared database. Oumayma's notes on #40 and #41: the last English message; in the admin history, a professional who acts as a patient or for a relative is shown as "Un patient" (`audit_logs.purpose` is now `personal` there); "Patients" no longer counts children without a login; "Autres" instead of "En attente ou en cours". The demo data has 8 more patients and about 330 past appointments, for the statistics. No migration. Docs 03, 06 and 09.
- Checked: build, lint, 161 unit and 345 e2e tests on a temporary Neon branch, the demo data twice, and `/admin/insights` in a headless browser.
- Stopped at: PR open, waiting for Oumayma's review. The new demo data is not on the shared database: `npm run db:seed` after the merge.
- Next: **Oumayma** reviews. **Youssef** writes the first report sections.

### 2026-12-19 (night), Oumayma, `feature/labs`
- Done: row 14. Role `lab`; tables `labs`, `lab_staff`, `lab_services`, `lab_patient_links` and `documents.lab_id` (migration `20261219240000_labs`, with checks). Public `/labs` (city, name, analyses with price and delay). The admin creates a lab and its first account at `/admin/labs`. A patient allows a lab, and withdraws it, under "Laboratoires autorisés" on `/patient/documents`; the lab then sees only their name and date of birth. At `/lab` the lab keeps its analyses and sends a result (PDF or photo, 5 MB) to a patient who allows it: it lands in the patient's documents as a lab result, "Envoyé par …", with a `lab_result` notification; the lab can't open it again. Every allow, withdraw and sent result writes an audit row. Demo: Laboratoire Démo Pasteur (`labo@carelink.test`), allowed by Sami, which sent his invented blood test. Spec in `documentation/specs`; docs 03, 06, 09, 11 and 13.
- Checked: build, lint, 161 unit and 329 e2e tests (9 new) on a local database, the demo data twice, and in a headless browser as visitor, Sami, the lab and the admin (withdraw, allow, send, analyses, new lab); axe at 1280, 390 and 320 px.
- Stopped at: PR open, waiting for Youssef. **The migration is not on the shared database.**
- Next: **Youssef** reviews; after the merge `npm run db:deploy` and `npm run db:seed`. **Oumayma**: `feature/multi-doctor-calendar` (row 17).
- Later: reviewed and merged #40 and #41, then merged `main` in. The admin history has the lab sentences, and the statistics count the laboratories.
- After Youssef's review: (1) a send locks the patient **before** checking the link, so an account deleted or a withdrawal at the same moment is seen (new test with two real connections; it fails with the old order); (2) changing the category of a lab's result is a 400 with a French message, not a 500. Also from the review: the `lab_result` notification links to "Mes documents", and the patient can search labs by name (only 20 are listed at once). 161 unit and 330 e2e tests pass on a local database; the search checked in a browser with axe.

### 2026-12-19 (night), Youssef, `feature/admin-insights`
- Done: row 12, without abuse reports. `GET /admin/insights` and `GET /admin/history` (`admin/insights.*`), page `/admin/insights`. The history never says which patient (Youssef's choice); patients who act are not named either. No migration. Spec in `documentation/specs`; docs 03, 09, 10, 11 and 13.
- For `feature/labs` (Oumayma): the filters already know the `lab` actions, but the page needs their sentences in `apps/web/src/app/admin/insights/history.tsx`.
- Checked: build, lint, 161 unit and 335 e2e tests (12 new) on a temporary Neon branch, and in a headless browser (numbers against the database, filters, pages, focus, axe at 1280, 390 and 320 px).
- Stopped at: PR open, built on `fix/last-english-messages` (#40). Not tried by hand by Youssef yet.
- Next: **Oumayma** reviews #40, then this one. **Youssef** tries the app by hand, then the report.

### 2026-12-19 (night), Youssef, `fix/last-english-messages`
- Done: reviewed #36, which reached `main` inside #37. Then the last English messages of the API in French, Zod's own messages included (`z.config` in `app.module.ts`), and "Mes documents" shows every reason the API gives. **New messages: write them in French, without a final full stop.**
- Checked: build, lint, 161 unit and 323 e2e tests (3 new) on a temporary Neon branch.
- Stopped at: PR open, no migration.
- Next: **Oumayma** reviews. **Youssef** agrees on the design of the admin statistics (row 12).

### 2026-12-19 (night), Oumayma, `docs/report`
- Done: the points of the #37 review, on Youssef's branch. (1) `npm run db:seed` also removes the appointments between demo patients and demo doctors that a rehearsal left, and their consultation summaries; before, a confirmed one at a demo time made the whole command fail. (2) Sami's check-in is never later than the moment of the seed, so Sami stays first in the waiting list before 08:50 too. (3) The demo plan says how to rehearse, and has the prescription scan as an optional step. Merged `fix/oumayma-day7` (#36) in, with the conflict in this file solved. Docs 06 and the report. No migration.
- Checked: build, lint, 161 unit and 319 e2e tests on a local database. A rehearsal was imitated there: the old command failed with `appointments_no_doctor_overlap`, the new one passed twice and left only the 9 demo appointments. The demo steps were not clicked through in the browser.
- Stopped at: PR #37, built on #36: merge #36 first.
- Next: **Youssef** reviews #36, then this. **Both** agree on who writes what in the report.

### 2026-12-19 (late night), Youssef, `docs/report`
- Done: the outline of the final report, with a proposed writer, the points and the sources of each section, a 10-minute demo scenario and a list to check before handing it in.
- Found while preparing the demo: the two demo requests for 10:00 can only be confirmed before 10:00 that day; the outline says what to do later in the day.
- Stopped at: PR open, built on `fix/photo-location`. The demo steps were read in the code and the demo data, not rehearsed.
- Next: **both** agree on the split, then write. Ask the professor for the format, the length and the language.

### 2026-12-19 (evening), Oumayma, `fix/oumayma-day7`
- Done: reviewed, approved and merged #31 (family), #32 (account), #33 (search filters), #34 (French and accessibility) and #35 (photo metadata): group 1 is complete. Then the day 7 fixes of her own parts: (1) the lifecycle messages in French (`transitions.ts`, `appointments.service.ts`), and the doctor profile, availability and secretary messages; `move-appointment.tsx` looks for the French texts; (2) a night pharmacy (until 24:00, then from 00:00 the next day) now says "Ouverte jusqu'à 08:00", and "Ouverte 24 h/24" when it never closes (`pharmacies/opening.ts`, with a test); (3) `/pharmacy` reloads after a duty change, so "De garde" shows at once; (4) after deleting a document the focus lands on the list title (`tabIndex={-1}`); (5) "Enregistrer les horaires" keeps the focus while saving (`aria-disabled` instead of `disabled`). No migration. Docs 10 and 13.
- Checked: build, lint, 152 unit and 319 e2e tests on a local database, and in the browser: a duty that starts now shows "De garde", the focus after saving hours and after a deletion, the French messages from the API.
- After Youssef's review: the pharmacy **search** still said "minuit", because it loaded only today's hours; it now loads the week, with an e2e test that compares the search and the page (an older test expected the wrong answer). "Ajouter la garde" keeps the focus too. 161 unit and 320 e2e tests pass on a local database; not tried in the browser.
- Stopped at: PR open, waiting for Youssef's second review.
- Next: **Youssef** reviews. **Oumayma** starts `feature/labs`.

### 2026-12-19 (late night), Youssef, `fix/photo-location`
- Done: #32, #33 and #34 were reviewed and merged by Oumayma; their migrations and the demo data are on the shared database. From the #32 review: the API keeps no metadata of a profile photo (`account/clean-jpeg.ts`) and accepts only a JPEG, which is what the page sends. NEXT TASKS rewritten.
- Checked: build, lint, 160 unit and 319 e2e tests on a temporary Neon branch; a real photo from Chrome keeps exactly the same pixels.
- Stopped at: PR open, no migration.
- Next: **Oumayma** reviews. **Youssef** drafts the outline of the report.

### 2026-12-19 (late night), Youssef, `fix/french-and-accessibility`
- Decided by Youssef: French everywhere.
- Done, on top of `feature/search-filters` (#33), no migration: home, login, sign-up, header and their messages in French with the look of `doctor-theme.ts` (no dark mode); "Aller au contenu"; the first wrong sign-up field gets the focus; "Notifications" with the unread number in the header; auth moved to Zod and class-validator removed; 10 sign-ups and 5 family invitations a minute; specialties and cities that differ only by capitals refused; admin buttons named and the focus after "Vérifier"; the user reloaded after the first `/doctor/profile`; neutral titles on the patient pages; the focus moved after drawing (`flushSync`) on 6 older pages; doc 11 corrected (the search needs JavaScript).
- Not done: hiding whether an invited email exists (needs a migration, doc 10). The lifecycle messages are Oumayma's (NEXT TASKS).
- Checked: build, lint, 151 unit and 319 e2e tests (2 new). In a headless browser as visitor, Sami, Dr Amira, admin and pharmacist: each fix, then axe on 21 pages at 1280, 390 and 320 px.
- Stopped at: PR open, after #32 and #33. Not tried by hand by Youssef yet.
- Next: **Oumayma** reviews #32, #33, then this one. **Youssef** tries them by hand; then the report.

### 2026-12-19 (night), Youssef, `feature/search-filters`
- Decided by Youssef: "Au cabinet" and "À domicile" are information and a filter; booking doesn't change.
- Done: row 11, built on `feature/account` (#32). Each result shows the next free time within 14 days (`AvailabilityService.nextFreeSlots`, the same calculation as the booking page); filters by free time, language and consultation type; order by earliest free time. Doctors tick languages and types on `/doctor/profile`; both show on their page. Migration `20261219220000_search_filters`. Spec and plan in `documentation/specs` and `documentation/plans`; docs 03, 06, 09, 11 to 13.
- Checked: build, lint, 151 unit and 317 e2e tests (7 new) on the temporary Neon branch `test-account`. In a headless browser: every filter, the profile form, then axe at 1280, 390 and 320 px.
- Stopped at: PR open, after #32. **Its migration is not on the shared database.** Not tried by hand by Youssef yet.
- Next: **Oumayma** reviews #32, then this one. **Youssef** starts the day 7 fixes.

### 2026-12-19 (night), Youssef, `feature/account`
- Decided by Youssef: deleting an account removes the identity and keeps the history; real medicine, pharmacy and doctor data waits until after the project (this also answers #29: not before the 24th).
- Done: row 10, after #31 (`feature/family`) was merged. Forgotten password (`/forgot-password`, `/reset-password`, messages on `/dev/outbox`), which also logs the account out everywhere; photos for everyone, public for verified doctors; deletion of a patient account; `/account` is in French. Migration `20261219180000_account` (`photos`, `password_resets`, `users.photo_id`, `users.sessions_valid_from`, status `deleted`). `useAuth()` has `refresh()`. Docs 03, 06, 07, 09 to 13.
- Checked: build, lint, 146 unit and 310 e2e tests (9 new) on a temporary Neon branch (`test-account`, expires 24 December). One full run lost a test process while it started (doc 12); the next one passed. In a headless browser: every path, then axe at 1280, 390 and 320 px.
- Stopped at: PR open, waiting for Oumayma's review. The migration of #31 is on the shared database; **the one of this PR is not.** Not tried by hand by Youssef yet.
- Next: **Oumayma** reviews this one. **Youssef** starts `feature/search-filters`.

### 2026-12-19 (evening), Youssef, `feature/family`
- Done: row 7. Children without an account (a user without email and password, with a patient profile) and adults who open chosen areas (appointments, treatments, record) to a family member who accepts. Table `family_links`, migration `20261219120000_family`. One global guard (`family/acting-for.guard.ts`): with the header `X-Patient-Id` the request runs as that patient, with the patient role only; routes say which access they need with `@ActsFor`. Routes `/family`; a child's notifications reach the guardian; audit rows name who acted. Page `/patient/family` ("Ma famille"), "Pour qui ?" on appointments, waiting room, treatments, record and the booking box. Demo: Lina (8), Sami's daughter; Ines lets Sami help with appointments and treatments. Docs 03, 06 to 13.
- Checked: build, lint, 146 unit and 301 e2e tests (17 new) and the demo data twice, on a temporary Neon branch (`test-family`, expires 24 December). In a headless browser, with real logins as Sami, Ines, Walid and Dr Amira: the whole path, then axe at 1280, 390 and 320 px.
- Stopped at: PR open, waiting for Oumayma's review. **The migration is not on the shared database.** Not tried by hand by Youssef yet.
- Next: **Oumayma** reviews. After the merge, `npm run db:deploy` and `npm run db:seed`. **Youssef** starts `feature/account`.

### 2026-12-19, Youssef, `feature/medical-record` and reviews
- Done: reviewed and merged #22, #24, #25, #26, #27 and #28 (Oumayma fixed the one bug found, in the #25 migration), and #30 (`fix/e2e-flaky`, reviewed by Oumayma). Migrations and demo data are on the shared database. Then merged `main` into #23 and fixed the conflicts, with the notes of Oumayma's review: a follow-up can't be before the consultation, and doc 03 says that a request still waiting is enough to share. `/doctor/patients` is now called "Dossiers partagés", because "Mes patients" is the list on `/doctor/follow-ups`.
- Also: `main` is locked on GitHub: a pull request and one approval are needed, for everyone. Spec and plan of `feature/family` written: children without an account, and adults who open chosen areas (appointments, treatments, record) to a family member.
- Checked: build, lint, 140 unit tests and 284 e2e tests on a temporary Neon branch. In the browser, Youssef tested treatments and pharmacies; the waiting room, reminders, documents and calendar are tested by Oumayma only.
- Stopped at: `feature/family` has its spec and plan, no code yet.
- Next: **Youssef** builds `feature/family`. **Oumayma**: see NEXT TASKS.

### 2026-12-18 (night), Oumayma, `feature/doctor-calendar`
- Done: row 6. Tables `doctor_time_off` (a constraint refuses two overlapping periods of one doctor) and `consultation_notes` (migration `20261218240000_doctor_calendar`, with checks). The free slots leave out days off (`availability/days-off.ts`); appointments already booked stay, and the doctor is told how many. `/doctors/me/calendar` (the week from Monday), `/doctors/me/time-off`, `/doctors/me/notes/:appointmentId` (a private note once the patient has arrived, a follow-up day, "done"), `/doctors/me/follow-ups`, `/doctors/me/patient-list` (name, number of consultations, last one, next appointment; nothing else; not `/doctors/me/patients`, which #23 uses). Pages `/doctor/calendar`, `/doctor/notes/[id]` and `/doctor/follow-ups` ("Calendrier" and "Suivis et patients" in the doctors' menu, which is now inside `<Suspense>` for the page with an id). The notes are not #23's consultation summaries: they stay the doctor's. Demo: Dr Amira's congress in three weeks and her note on Walid's last consultation. Docs 03, 06, 07, 09, 11 and 13.
- Checked: full build, lint, 130 unit and 272 e2e tests on a local database (10 new), and in the browser as Dr Amira (week, days off added, refused when overlapping, no free time that day, removed; note saved; follow-up done; unknown note) and as Sami (no access); axe at 1280, 390 and 320 px.
- Stopped at: PR open, built on `feature/documents` (#27), waiting for Youssef. Not run on Neon yet.
- Next: **Youssef** merges #22, #24, #25, #26, #27, then this one. **Oumayma**: try the scan and the document reading with the real key; test `main` on her PC.

### 2026-12-18 (evening), Oumayma, `feature/documents`
- Done: row 4. Tables `documents`, `document_contents` (the bytes, kept in the database: 5 MB and 50 per patient at most) and `document_shares` (migration `20261218220000_documents`, with checks). `/documents` (patient): upload a PDF or a photo (type from the first bytes), name, category, date; list, open, rename, delete; share one with a doctor they have had an appointment with, and withdraw it. `/doctors/me/documents` (doctor): the documents shared now; each opening writes `document.opened` in the audit log. On request the AI copies the text (`DocumentReader`, same key as the scan); it stays "à vérifier" until the patient checks it. Pages `/patient/documents` ("Mes documents" in the header) and `/doctor/documents` ("Documents partagés" in the doctors' menu). Demo: Sami's invented lab result (a small PDF), shared with Dr Amira. Docs 03, 06, 07, 09, 10, 11 and 13.
- Checked: full build, lint, 128 unit and 264 e2e tests on a local database (10 new), and in the browser as Sami (add, share with Dr Karim, AI not available without a key, filter, open) and as Dr Amira and Dr Karim; axe at 1280, 390 and 320 px.
- Stopped at: PR open, built on `feature/reminders` (#26), waiting for Youssef. Not tried with the real AI key yet. Not run on Neon yet.
- Next: **Youssef** merges #22, #24, #25, #26, then this one. **Oumayma**: try the scan and the document reading with the real key; then `feature/doctor-calendar` if time is left.

### 2026-12-18 (late afternoon), Oumayma, `feature/reminders`
- Done: row 2. `AppointmentReminders.sendDue()`, every minute from `main.ts`: a reminder of each confirmed appointment the day before (within 24 hours) and on the day (within 2 hours), each once (columns `reminded_day_at`, `reminded_soon_at`); only the second when it is already that close. `SlotFreedNotifications`: when a confirmed time comes free more than an hour ahead (cancelled, or moved), the doctor's patients booked later within 14 days get one `slot_freed` notice each (10 at most), never told who cancelled, and nothing if the time is taken again. The appointment event now carries `from`. On `/notifications`, a patient's notices link to where they can act. Migration `20261218200000_reminders`. Docs 03, 06, 07, 09, 10, 11 and 13.
- Checked: full build, lint, 127 unit and 254 e2e tests on a local database (6 new), and in the browser: a reminder sent by the running API's timer, then Sami cancels and Walid (booked later) gets the notice with "Déplacer mon rendez-vous"; axe at 1280, 390 and 320 px.
- Stopped at: PR open, built on `feature/waiting-room` (#25), waiting for Youssef. Not run on Neon yet.
- Next: **Youssef** merges #22, #24, #25, then this one. **Oumayma**: `feature/documents` if time is left.
- Later (evening): the notes of the #22 review, on `feature/treatments` and merged down the stack. (1) Each dose records the units it took off (`treatment_intakes.units_taken`, added to the treatments migration, which is not on Neon yet), and an undo gives back exactly that: with 1 unit left and 2 per dose, taken gives 0 and undo gives 1, with a test. (2) `types.ts` and `site-header.tsx` keep `main`'s single quotes on existing lines, and the new lines use them too. 127 unit and 255 e2e tests and the full build pass on the top of the stack.

### 2026-12-18 (afternoon), Oumayma, `feature/waiting-room`
- Done: row 9. `GET /patients/me/waiting-room`: for each appointment of today where the patient has arrived, their position (first arrived first, like the clinic's waiting list), the patients ahead (counted, never named), whether a consultation is running, and an estimated wait, always called an estimate: today's real consultation length once there are two, otherwise the booked length, plus what is left of the running one, rounded up to 5 minutes. Notices: `queue_next` once to the first patient waiting, `queue_turn` when the doctor starts the consultation. Migration `20261218180000_waiting_room`: `appointments.started_at` and `completed_at` (set by the lifecycle, checked), two notification types. Page `/patient/waiting-room` (reloads every 30 seconds), linked from "Mes rendez-vous". Docs 03, 06, 07, 09, 10, 11 and 13.
- Also: reviewed and approved #23 (medical record); merged `main` (#14) into #22 and #24, and #22 into #24, so they merge one after the other with no conflicts.
- Checked: full build, lint, 127 unit and 248 e2e tests on a local database (10 new, and the lifecycle test now expects the two notices), and the page in the browser as Sami and Ines with Dr Amira's real changes, with axe at 1280, 390 and 320 px.
- Stopped at: PR open, built on `feature/pharmacies` (#24), waiting for Youssef. Not run on Neon yet.
- Next: **Youssef** merges #22, #24, then this one. **Oumayma** starts `feature/reminders`.

### 2026-12-18, Oumayma, `feature/pharmacies`
- Done: row 8. Role `pharmacist`; tables `pharmacies`, `pharmacy_hours`, `pharmacy_duties` (a constraint refuses two overlapping duties), `pharmacy_stock` and `pharmacy_staff` (migration `20261218140000_pharmacies`, with checks). Public search `/pharmacies` (city, name, "Ouvertes maintenant", "De garde", a medicine) and `/pharmacies/[id]` (week's hours, duties of the next 14 days). "Où le trouver" on each medicine page. A pharmacist manages only their own pharmacy at `/pharmacy`: stock, hours, duties (404 for any other). The admin creates a pharmacy with its first pharmacist at `/admin/pharmacies`, with audit rows. A pharmacy's stock doesn't change the national status of a medicine. Demo: 6 pharmacies, one open at night, duties that follow today's date, and `pharmacie@carelink.test`. Docs 03, 06, 07, 09, 10, 11 and 13.
- Checked: full build, lint, 99 unit and 211 e2e tests on a local database (35 new), and the pages in the browser as visitor, pharmacist and admin, with axe at 1280, 390 and 320 px.
- Stopped at: PR open, waiting for Youssef's review. Built on `feature/treatments` (#22), so merge #22 first; `main` with #14 merged in. Not run on Neon yet.
- Next: **Youssef** reviews #22, then this one. **Oumayma** starts `feature/waiting-room`.

### 2026-12-18, Oumayma, `feature/treatments`
- Done: row 5. Tables `treatments` and `treatment_intakes` (migration `20261218100000_treatments`, with checks). API `/treatments` (patient only, 404 for anyone else): list, add, refill or stop counting, stop, mark a dose taken or missed (or take it back). A taken dose comes off the units left. When 5 days or fewer are left and the treatment goes on longer: a warning and one `treatment_refill` notification, with the stock of the linked medicine and whether another brand is in stock. Reminders: `TreatmentReminders.sendDue()`, started every minute from `main.ts`, sends one `treatment_reminder` within 30 minutes after a dose nobody marked. Page `/patient/treatments` with the #10 look, and "Mes traitements" in the header. The dose is always the patient's text: CareLink never chooses or changes one. Demo: two treatments for Sami, one out of stock and almost finished. Docs 03, 06, 07, 09, 10, 11 and 13.
- Checked: full build (web with stand-in fonts), 102 unit and 202 e2e tests on a local database (29 new), a real reminder from the running API, and the page in the browser at 1280, 390 and 320 px with axe.
- Stopped at: PR open, waiting for Youssef's review. Not run on Neon yet.
- Next: **Youssef** reviews. **Oumayma** starts `feature/pharmacies`.

### 2026-12-18 (night), Oumayma, `feature/prescription-scan`
- Done: fixed the build problem of the #14 review: the tabs read the URL inside `<Suspense>`, and the same links show while it loads. Reviewed and merged #20 (the plan, with Oumayma's order: treatments, pharmacies, waiting room, reminders, then documents and the doctor's calendar if time is left; group 2 only if time is left) and #21 (rescheduling). Merged `main` into #14.
- Checked: full build (web with stand-in fonts), 113 unit and 189 e2e tests on a local database, with a stand-in for the AI.
- Stopped at: #14 waits for Youssef's second review. Not tried with the real AI yet.
- Next: **Youssef** reviews #14. **Oumayma** starts `feature/treatments`.

### 2026-12-18, Youssef, `feature/medical-record`
- Done: row 3 of the plan. Decided by Youssef: **a doctor sees a record only after the patient shares it** (and the patient can withdraw it), and **consultation summaries are part of the record**. One table `medical_entries` (condition, allergy, vaccination, consultation) with source (patient or doctor), author and date; corrections add a row and mark the old one `replaced`, removals mark it `entered_in_error`; only the author changes an entry. Table `record_shares`. The database refuses two current summaries for one appointment and a summary written by a patient. Patient: `/patient/record` ("Mon dossier", filters, add, correct, remove, share with a doctor they had an appointment with). Doctor: `/doctor/patients` ("Mes patients": shared records, add, summaries to write for completed appointments). Every read of a record by a doctor and every change writes an `audit_logs` row. Demo data: Sami's record (3 entries), shared with Dr Amira. Spec and plan in `documentation/specs` and `documentation/plans`; docs 03, 06, 07, 09, 10, 11 and 13.
- **Migration `20261218090000_medical_record`**: tested on a temporary Neon branch (`test-medical-record`, expires 25 December), **not applied to the shared database**. After the merge: `npm run db:deploy`, then `npm run db:seed`.
- Also: `main` (#20, #21) merged in. Found flaky e2e tests that were already there (see Blockers / requests).
- Checked: build, lint, 101 unit tests, 191 e2e tests on the Neon test branch (11 new; all pass with one worker; with all files at once, unrelated tests sometimes fail, see Blockers). Browser check by Youssef passed.
- Stopped at: PR open, waiting for Oumayma's review.
- Next: **Oumayma** reviews, then `npm run db:deploy` and `npm run db:seed` after the merge. **Youssef** re-reviews #14 when it's fixed, `fix/e2e-flaky`, then row 7 (`feature/family`).

### 2026-12-18, Youssef, `feature/rescheduling`
- Done: row 1 of the plan. `POST /appointments/:id/reschedule`. Decided by Youssef: **a confirmed time is kept until the move is accepted.** A patient's move of a confirmed appointment is a new request linked to it; confirming that request gives up the old time in the same transaction. A patient's request is replaced at once; the doctor or secretary moves a confirmed appointment at once. Refused, withdrawn or closed moves let go of the old one; a waiting move closes when the old one is cancelled, checked in or absent. Views get `canReschedule`, `movedFrom`, `movedTo`, `pendingMove`; four notifications. "Déplacer" on "Mes rendez-vous" and on the doctor and secretary board (shared `components/move-appointment.tsx`). Spec and plan in `documentation/specs` and `documentation/plans`; docs 03, 08, 09, 11 and 13. No migration.
- Also: built on `fix/demo-seed-and-scope` (#20, still open), so this file has the plan.
- Checked: build, lint, 95 unit tests, 180 e2e tests on Neon (17 new; two moves of one appointment at the same moment give one 201 and one 409). Browser check by Youssef passed.
- Stopped at: PR open, waiting for Oumayma's review (after #20).
- Next: **Oumayma** reviews #20, then this one. **Youssef** re-reviews #14 when it's fixed, then starts `feature/medical-record`.

### 2026-12-17 (late night), Youssef, `fix/demo-seed-and-scope`
- Decided: we no longer stop at the MVP, and #13 and #14 go in (Open decisions, decision log).
- Done: reviewed #13 (medicines, with #18's fixes inside): approved and merged; that also closed #18, and #19 had been merged by Oumayma. `npm run db:deploy` and `npm run db:seed` on Neon (17 medicines). Reviewed #14: changes requested, because `npm run build` fails on `/medicines/[id]` (`usePathname()` outside `<Suspense>`); the fix is in the review. The rest of #14 is good, and the Claude call matches the current SDK.
- Found: one e2e test failed on Neon after the merge. During the admin browser check, the demo admin verified Dr Rania, the seed's pending doctor, and the doctor search test expects her hidden. The seed now restores the demo doctors' verification and puts the demo accounts back to active, so `npm run db:seed` undoes admin changes.
- Stopped at: PR open, waiting for Oumayma's review.
- Later: wrote "Final product plan": every part of the master brief, ordered, with an owner, and the future features. Goal (Youssef): everything by 24 December.
- Next: **Oumayma** fixes #14, reviews this PR and the plan. **Youssef** starts `feature/rescheduling`.

### 2026-12-17 (night), Youssef, `feature/admin`
- Done: #17 was merged by Oumayma. Built the admin feature (scope A; no migration). API under `/admin`: doctors by verification status, verify / refuse / withdraw (the doctor is notified), user search with suspend / reactivate (an admin can't suspend themselves), secretary accounts, new specialties and cities. Every change writes one `audit_logs` row in the same transaction. Page `/admin` in French with the #10 look, links in the header and on `/account`. Spec and plan in `documentation/specs` and `documentation/plans`; docs 03, 07, 09, 11 and 13.
- Also: the doctor search used `$transaction([...])`, which ran outside the e2e test transaction; it now uses `Promise.all`, so tests see their own rows.
- Also: Oumayma's full task list (commit `ba3de3a` on `fix/patient-dashboard`) was pushed after #17 was merged, so it never reached `main`. It is in this PR.
- Checked: build, lint, 83 unit tests, 151 e2e tests on Neon (15 new). Browser check by Youssef passed.
- Stopped at: PR open, waiting for Oumayma's review.
- Next: **Oumayma** reviews `feature/admin`. **Both** decide #13 and #14. **Youssef** does the day 7 fixes.

### 2026-12-17 (late evening), Oumayma, `fix/appointment-rules`
- Done: reviewed and merged PR #17. Then: (1) a secretary who is also the patient of an appointment is now the patient on it, so they can't confirm or check in their own request (note of the #11 review); (2) a booking locks the doctor's row (shared) and checks the time again, so a confirmation in the same instant can't leave an open request; (3) a test that confirms two requests at the same moment on a real database. `TAKEN_STATUSES` is now one list. Docs 03, 08 and 13. No migration.
- Checked: 83 unit and 139 e2e tests on a local database. Without the confirmation lock, the new test fails 2 times out of 3.
- Stopped at: PR #18 open, waiting for Youssef's review. Not run on Neon yet.
- Next: **Youssef** reviews. **Both** decide #13 and #14. **Oumayma** starts the report.
- Later (night): reviewed and merged PR #19 (admin), and merged `main` in. 83 unit and 154 e2e tests pass on a local database.

### 2026-12-17 (late evening), Youssef, `fix/patient-dashboard`
- Done: reviewed #11 (secretary): approved with one note for day 7, merged, `npm run db:deploy` and `npm run db:seed` on Neon; after that, build, 83 unit tests and all 136 e2e tests pass on Neon. Then fixed the two remarks of Oumayma's #16 review: a warning with "Réessayer" when the list can't be reloaded (and the 409 message no longer says the list is up to date), and the header rows wrap on phones (same classes as #13). Doc 11.
- Stopped at: PR open, waiting for Oumayma's review. The header at 390 and 320 px was not checked in a browser yet.
- Next: **Oumayma** reviews. **Both** decide #13 and #14. **Youssef** starts `feature/admin`.

### 2026-12-17 (evening), Youssef, `feature/patient-dashboard`
- Done: reviewed and merged #8 (doctor dashboard), #9 (architecture docs) and #10 (doctor pages' look), and answered the secretary question on #11 (agreed). Built `GET /patients/me/appointments` (`{ upcoming, history }`: active and not ended, soonest first; the others, newest first, last 20) and the page `/patient/appointments` with "Annuler", using the look of #10. Links in the header and after a booking. Every cancelled appointment shows "Annulé", because the database doesn't keep who cancelled or why. Spec and plan in `documentation/specs` and `documentation/plans`; docs 03, 09, 11 and 13.
- Checked: build, lint, 82 unit tests, 124 e2e tests on Neon (6 new). Browser check by Youssef passed.
- Stopped at: PR #16 open, waiting for Oumayma's review.
- Next: **Oumayma** reviews the patient dashboard. **Youssef** reviews #11, decides #13 and #14 with Oumayma, then starts `feature/admin`.

### 2026-12-17 (evening), Oumayma, `feature/doctor-pages-design`
- Done: merged booking into the new look. The free times are buttons in the new design. Fixed the two remarks of the #15 review: the box closes when the week changes, and the keyboard focus goes to the green message or back to the time. The note about other requests for the same time is in the new dashboard.
- Checked: 82 unit and 118 e2e tests on a local database, browser and accessibility check at 1280, 390 and 320 px.
- Next: **Youssef** reviews #8, #9, then this one.

### 2026-12-17 (evening), Oumayma, `feature/doctor-dashboard`
- Done: reviewed and merged `feature/booking` (PR #15). Merged `main` into this branch. Confirming a request now cancels the doctor's other requests for that time in the same transaction and tells each patient "Ce créneau a été attribué à un autre patient." The doctor sees a note before confirming. Docs 03, 08, 09 and 13.
- Checked: 82 unit tests and 118 e2e tests on a local database, not yet on Neon. Three confirmations at the same moment for one slot, 20 times: always one 200 and two 409.
- Known limit: a patient who books in the same instant as the confirmation can still leave one `pending` request. The doctor can refuse it.
- Stopped at: PR #8 is ready for review.
- Next: **Youssef** reviews #8, then starts `feature/patient-dashboard`.

### 2026-12-17, Oumayma, `feature/medicines`
- Done: table `medicines`, `GET /medicines` and `GET /medicines/:id`, pages `/medicines` and `/medicines/[id]`, 17 invented medicines in the demo data, 2 unit tests and 10 e2e tests, all passing on a local database. Checked in the browser and with axe-core. Docs 03, 06, 07, 09, 11 and 13.
- Also: a "Médicaments" link in the shared header, which now wraps on phones instead of being squeezed (remark 2 of the PR #12 review).
- Stopped at: draft PR, built on `feature/secretary`. The migration is not applied to Neon.
- Next: **Oumayma** chooses the AI provider for `feature/prescription-scan`. The key goes in the root `.env.local`, never in git.
- Later (evening): booking and the closing of other requests merged in. Unit tests: 85 passed, e2e tests: 138 passed, on a local database.
- Later (evening): `main` with the patient dashboard merged in. Whether this goes into the project is still to decide with Youssef (see Blockers / requests).

### 2026-12-17, Oumayma, `feature/secretary`
- Done: link between doctors and secretaries, `/doctor/secretaries`, front desk `/secretary` with check-in and waiting list (also on the doctor dashboard), `/notifications`, two links on `/account`. Patient requests and cancellations are now sent to the secretaries too. 1 more unit test and 11 more e2e tests, all passing on a local database. Checked in the browser as secretary, doctor and patient. Docs 03, 06 to 09, 11 and 13.
- Stopped at: draft PR. **The migration is not applied to Neon**, because Youssef hasn't agreed to the link yet. Built on `feature/doctor-pages-design`.
- Next: **Youssef** answers and reviews. After the merge: `npm run db:deploy`, then `npm run db:seed`.
- Later (evening): booking and the closing of other requests merged in. A secretary who confirms a request also closes the others. 83 unit and 129 e2e tests pass on a local database.
- Later (evening): Youssef agreed to the link. Someone who is linked but no longer a secretary gets no more notifications, with a test. `main` merged in (#8, #9, #10). PR ready for review.
- Later (evening): reviewed and merged PR #16 (patient dashboard), and merged `main` in. 83 unit and 136 e2e tests pass on a local database.

### 2026-12-17, Oumayma, `feature/doctor-pages-design`
- Done: new look for `/doctors/[id]`, `/doctor/dashboard`, `/doctor/availability` and `/doctor/profile`, shared in `doctor-theme.ts`. Accessibility fixes: changes are announced, the keyboard keeps its place, no sideways scrolling at 320 px, stronger borders and focus. Checked with axe-core and the keyboard. Doc 11. No API change, no migration.
- Stopped at: built on `docs/architecture`, so it can only be merged after it.
- Next: **Youssef** fixes the shared pages (see Blockers / requests). **Both** agree on the language.

### 2026-12-17, Oumayma, `docs/architecture`
- Done: docs 07 (architecture, modules, path of a request) and 08 (seven design patterns with their place in the code). Corrected two rows of the pattern table in this file to match the code.
- Stopped at: built on `feature/doctor-dashboard`, so it can only be merged after it.
- Later: doctor search and booking added.
- Next: add admin to the module diagram when it is merged.

### 2026-12-17, Oumayma, `feature/doctor-dashboard`
- Done: `GET /doctors/me/dashboard` and the page `/doctor/dashboard` (requests to answer, appointments by day, a button for each possible step), a menu for the doctor pages, and a link to it on `/account`. 2 more e2e tests. Checked in the browser with a real login. Docs 03, 09 and 11.
- Stopped at: built on `feature/appointment-lifecycle`, so it can only be merged after it. All 77 e2e tests pass on Neon.
- Next: **Youssef** reviews the three open PRs in order. **Both** agree on the link between secretaries and doctors, then **Oumayma** starts `feature/secretary`.

### 2026-12-17 (afternoon), Youssef, `feature/booking`
- Later: reviewed PR #7 (appointment lifecycle): approved with two follow-ups (other pending requests for a slot stay `pending` after one is confirmed; message language) and merged. `main` merged into this branch.
- Done: second review of PR #6 (availability): approved and merged; `main` merged into this branch. Applied the code review of tasks 1–3: `$transaction` called directly (the `inTransaction` helper is gone), 10 s `maxWait`/`timeout` for Neon, a doctor can't book with their own profile (403), tests for a partial overlap and a patient without profile. Task 4: a test sends two requests of one patient at the same moment and expects one 201 and one 409 (without the lock it got two 201s, 4 times out of 4). Task 5: the free times on `/doctors/[id]` are buttons, with a confirmation box. Docs 03, 09, 11 and 13; spec and plan updated.
- Checked: build, lint, 82 unit tests, 115 e2e tests on Neon. Browser check by Youssef passed (login and back, select, cancel, send, same time again refused, doctor sees labels).
- Note: one early e2e run of the availability tests failed once on Neon and could not be reproduced (16 runs passed). If it happens again, keep the error message.
- Stopped at: finished. PR #15 is open (GitHub first answered 500 to every try; it worked later the same day).
- Next: **Youssef** reviews PR #7, then starts `feature/patient-dashboard`. **Oumayma** reviews the booking PR once #7 is merged.

### 2026-12-17, Youssef, `feature/booking` (first part)
- Done: spec and plan (`documentation/specs/2026-12-17-booking-design.md`, `documentation/plans/2026-12-17-booking.md`). Branch made from `feature/appointment-lifecycle`, as asked. `POST /appointments` (patient only): checks the slot with `getFreeSlots`, locks the patient row, refuses an overlapping active appointment of the patient (any doctor), creates a `pending` request and sends the event, so the doctor is notified. French messages. Unit tests and 17 e2e tests pass; all 92 e2e tests pass.
- Also: `booking` adds `AvailabilityService` to `AppointmentsService`; `appointments.e2e-spec.ts` got the extra constructor argument.
- Stopped at: code review of tasks 1–3 done, fixes not applied yet: (1) remove `prisma/transaction.ts` and call `$transaction` directly (Prisma 7 transaction clients can open nested ones, as savepoints); (2) give the transaction `{ maxWait: 10_000, timeout: 10_000 }` for Neon; (3) refuse booking with your own doctor profile; add tests for a patient without profile and a partial overlap.
- Next: **Youssef** applies these fixes, then tasks 4–8 (the two-requests-at-once test, the booking box on `/doctors/[id]`, browser check, docs, PR as a draft until #6 and #7 are merged).

### 2026-12-17, Youssef, `feature/doctor-search`
- Done: `GET /doctors` search (name, specialty, city; every word must be in the first or last name; `%` and `_` escaped; verified and active doctors only; 20 per page, sorted by last name) and the French page `/doctors` (GET form with the filters in the URL, cities grouped by governorate, paging, loading, empty and error states). Links from the home page and header. 22 unit tests, 17 e2e tests on Neon, manual browser check passed (10 points). Docs 03, 09, 11 and 13; spec and plan in `documentation/specs` and `documentation/plans`.
- Also: PR #5 (auth) was reviewed and merged by Oumayma; merged `main` into this branch.
- Known limit: after a search the keyboard focus goes back to the top of the page (classic form behaviour).
- Stopped at: PR open, waiting for Oumayma's review.
- Next: **Oumayma** reviews and merges `feature/doctor-search`. **Youssef** reviews PR #6 (availability), then starts `feature/booking`.
- Reviewed and merged by Oumayma (PR #12), with three small remarks.

### 2026-12-16, Oumayma, `feature/appointment-lifecycle`
- Done: appointment state machine, `GET /appointments/:id`, `PATCH /appointments/:id/status`, and notifications sent by an event listener. 8 unit tests and 11 e2e tests; tried on the running API with real logins. Docs 03, 08, 09 and 13.
- Stopped at: built on `feature/availability`, so it can only be merged after it. All e2e tests pass on Neon. No page yet: the buttons come with the dashboards.
- Next: **Youssef** reviews `feature/availability`, then this one. **Oumayma** starts `feature/doctor-dashboard`.

### 2026-12-16, Oumayma, `feature/availability`
- Done: reviewed `feature/auth`, fixed the login redirect there (`safeNext()`) and merged it (PR #5). Built the weekly schedule and free slots: API, pages `/doctor/availability` and free slots on `/doctors/[id]`, 7 unit tests and 25 e2e tests, docs 03, 06, 09, 11 and 13. Checked in the browser with a real login.
- Stopped at: ready for review. All e2e tests pass on Neon.
- After Youssef's review (2026-12-17): slot dates no longer depend on the browser, a week can end at midnight, two saves at once can't mix two weeks, unknown slot parameters are refused. 42 unit and 66 e2e tests pass on a local database.
- Next: **Youssef** reviews and merges this one, then starts `feature/doctor-search`. **Oumayma** runs `npm run test:e2e -w api` on Neon, then starts `feature/appointment-lifecycle`.
- Second review by Youssef: approved and merged (PR #6, 2026-12-17). All 83 e2e tests pass on Neon.

### 2026-12-16, Youssef, `feature/auth`
- Done: register, login, logout and me endpoints; argon2id passwords; 24-hour JWT in an httpOnly cookie (Bearer also accepted); `JwtAuthGuard`, `RolesGuard`, `@Roles`, `@CurrentUser`; login rate limit; login, register and account pages. Merged `main` (PR #4, doctor profiles) and connected it: a global `SessionGuard` sets `request.user`, so `/doctors/me` works with a real login; one web API helper. 34 unit tests, 39 e2e tests on Neon, manual browser check passed (including `dr.amira` on `/doctor/profile`). Docs 09, 10 and 13 updated.
- Note: PR #4 was merged by its author, without the review the team rules ask for. Login takes ~0.25 s (up to 1 s when Neon wakes up) because of argon2; we keep it.
- Stopped at: PR open, waiting for Oumayma's review.
- Next: **Oumayma** reviews and merges `feature/auth`, then continues `feature/availability`. **Youssef** starts `feature/doctor-search`.

### 2026-12-16, `feature/doctor-profiles` (Oumayma's task)
- Done: API for specialties, cities, the public doctor profile and the doctor's own profile; pages `/doctors/[id]` and `/doctor/profile`; 4 unit tests and 14 e2e tests; docs 03, 09, 11 and 13. PR #3 was merged by Youssef.
- Stopped at: ready for review. `/doctor/profile` was tested with a simulated login only, because `feature/auth` doesn't exist yet.
- Next: **Youssef** reviews and merges, then builds `feature/auth` (see Blockers / requests). **Oumayma** starts `feature/availability`.

### 2026-12-15, `feature/database-schema` (Oumayma's task)
- Done: Prisma 7 schema (10 tables), first migration with the no-double-booking constraint, `PrismaService`, fake seed data, 16 database tests, ER diagram. The API and Prisma now read the root `.env.local`. README setup steps updated for Neon.
- Also done: merged PR #1 and PR #2. Migration and demo data applied to Neon (`production` branch); all 17 e2e tests pass there.
- Stopped at: ready for review.
- Next: **Youssef** reviews and merges the PR, then starts `feature/auth`. **Oumayma** starts `feature/doctor-profiles` after the merge.

### 2026-12-15 (evening), Youssef, `chore/neon-setup`
- Done: checked the project state. Oumayma accepted the GitHub collaborator invite. Invited her to the Neon organization `org-bitter-frog-13673567` as `member` (pending her acceptance).
- Stopped at: PR #1 and PR #2 still open with no review. No schema or auth code yet.
- Next: **Oumayma** accepts the Neon invite, merges #1 then #2, runs `neon init`, starts `feature/database-schema`. **Youssef** reviews her schema PR, then starts `feature/auth`.

### 2026-12-15 (end of day), Youssef, `chore/neon-setup`
- Done: Neon CLI installed and signed in. Repo linked to Neon project `damp-breeze-16434846` (`neon.ts`, `@neon/config`, `@neon/env`). Neon plugin (skills + MCP server) installed for Claude Code and MCP signed in. Connection tested from this PC (PostgreSQL 18, database empty). Docs and NEXT TASKS updated for Oumayma.
- Stopped at: day 1 setup complete on Youssef's side. **PR #1 and PR #2 are open and waiting for Oumayma's review.** `main` does not have these changes until they're merged. No database tables exist yet.
- Next: **Oumayma** merges #1 then #2, does first-time setup, starts `feature/database-schema`. **Youssef** confirms the Neon org invite, reviews her schema PR, then starts `feature/auth`.

### 2026-12-15, Youssef, `docs/claude-md-update`
- Done: added NEXT TASKS, first-time setup, session routine, definition of done, task dependencies and open decisions to this file. Repo created (public) and Oumayma invited as collaborator.
- Stopped at: PR open for Oumayma to review.
- Next: see **NEXT TASKS** at the top.

### 2026-12-15, Youssef, initial setup on `main`
- Done: npm-workspace monorepo with `apps/api` (NestJS, removed the generator's telemetry package) and `apps/web` (Next.js + Tailwind). Both build; API test passes. Added `docker-compose.yml` (Postgres/PostGIS), `.env.example`, PR template, this file, `documentation/` with the master brief and doc skeleton.
- Stopped at: skeleton only, no database code yet.
- Next: **Oumayma** starts `feature/database-schema` (Prisma in `apps/api`, models for User, Role, PatientProfile, DoctorProfile, Specialty, City, Availability, Appointment, Notification, AuditLog + fake seed). **Youssef** starts `feature/auth`.
