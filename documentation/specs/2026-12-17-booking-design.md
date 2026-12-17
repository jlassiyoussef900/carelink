# Design: `feature/booking` (patients request an appointment)

Owner: Youssef. Status: design agreed 2026-12-17, not built yet.

Depends on:
- `feature/availability` (PR #6, changes requested): `AvailabilityService.getFreeSlots()`, the free slots on `/doctors/[id]`, `tunis-time.ts`.
- `feature/appointment-lifecycle` (PR #7, draft, built on #6): `AppointmentsModule`, the state machine, `APPOINTMENT_STATUS_CHANGED`, the notifications, `isOverlapError()`.

**Branch:** `feature/booking` starts from `feature/appointment-lifecycle`, so this PR also shows the commits of #6 and #7 until they are merged. When they are merged, `main` is merged into `feature/booking`. If Oumayma changes #6 or #7 (for example after the review of #6), `feature/booking` merges her branch again.

## Decisions

| Question | Decision | Why |
|---|---|---|
| Where to build | On Oumayma's `appointments` module (branch from `feature/appointment-lifecycle`) | She asked for it in `CLAUDE.md`; one module for appointments, one state machine |
| Booking model | Request-and-confirm: booking creates a `pending` appointment; the doctor confirms it with the lifecycle route | Open decision "Proposed: request-and-confirm", which the schema and the lifecycle already follow |
| Confirmation step | A box on the doctor's page, with "Annuler" and "Confirmer" | No booking by accident, and no extra page |
| Not logged in | The slot buttons still show; a click sends to `/login?next=/doctors/<id>` | Visitors see the free times; login brings them back. The chosen slot is not kept, to keep it simple |
| Patient limit | A patient can't have two active appointments at the same time, with any doctor | Stops double clicks and impossible schedules; no other limit |
| Making the limit reliable | Lock the patient's row (`SELECT … FOR UPDATE`) in a transaction, then check, then create | No migration (Oumayma has one open in #11); only slows down requests of the same patient |
| Validation | Zod (`@Body({ schema })`) | The style chosen for new code |
| Language | French messages on the page and in the API errors of this route | The page shows these messages as they are. The other appointment routes answer in English; the page that shows those translates them |

## API (`apps/api/src/appointments/`)

### Endpoint

`POST /api/appointments`. Logged-in **patient** only.

Body (strict, unknown fields refused):

| Field | Rule |
|---|---|
| `doctorId` | UUID |
| `startsAt` | ISO 8601 date-time with an offset (`z.iso.datetime({ offset: true })`), for example `2026-12-22T08:30:00.000Z` |

The end time is not sent: it comes from the slot (the doctor's `slotMinutes`).

### Steps

1. **Patient.** Find the `PatientProfile` of the logged-in user. None: 403 "Seuls les patients peuvent prendre rendez-vous" (the same as a missing `patient` role).
2. **Free slot.** `availability.getFreeSlots(doctorId, { from: tunisDate(startsAt), days: 1 })`.
   - The doctor is unknown, not verified, or suspended: 404 (thrown by `getFreeSlots`).
   - No free slot starts exactly at `startsAt` (same millisecond): 409 "Ce créneau n'est plus disponible". This covers a time that is taken (a confirmed appointment), past, outside the schedule, or not on the slot grid.
   - Otherwise `endsAt` is that slot's `endsAt`.
3. **Transaction** (see "Transactions and tests"):
   1. `SELECT id FROM patient_profiles WHERE id = $1 FOR UPDATE`.
   2. Look for an appointment of this patient with status `pending`, `confirmed`, `checked_in` or `in_progress` where `startsAt < new.endsAt` and `endsAt > new.startsAt`. Found: 409 "Vous avez déjà un rendez-vous à cette heure".
   3. Create the appointment: `status: pending`, `select: appointmentFields`.
4. **Event**, after the transaction has committed: `APPOINTMENT_STATUS_CHANGED` with `status: 'pending'`, `actor: 'patient'`, `doctorUserId`, `patientUserId`. Her listener creates "Nouvelle demande de rendez-vous." for the doctor.
5. **Answer 201** with `toView(row, 'patient')`: the same shape as `GET /appointments/:id`, with `nextStatuses` (`['cancelled']`), so the patient can cancel with `PATCH /appointments/:id/status`.

A pending request never takes a slot from others: several patients may request the same time, and the database refuses a second **confirmation** (`appointments_no_doctor_overlap`, already turned into a 409 by the lifecycle).

### Errors

| Code | When |
|---|---|
| 400 | Invalid body (not a UUID, not a date-time, unknown field) |
| 401 | Not logged in |
| 403 | Logged in but not a patient, or booking with your own doctor profile |
| 404 | Doctor not found, not verified or suspended |
| 409 | Not a free slot, or the patient already has an active appointment at that time |

### Who can call it

Her controller has `@Roles('patient', 'doctor')` on the class. The new method adds `@Roles('patient')`; `RolesGuard` uses `getAllAndOverride`, so the method's roles win.

### Files

| File | Job |
|---|---|
| `appointments/booking.ts` (new) | `bookSchema` (Zod), `ACTIVE_STATUSES`, `findSlot(slots, startsAt)`: pure, unit-tested |
| `appointments/booking.spec.ts` (new) | Unit tests for the schema and `findSlot` |
| `appointments/appointments.service.ts` | New `book(user, body)` |
| `appointments/appointments.controller.ts` | New `@Post() @Roles('patient') @HttpCode(201)` route |
| `appointments/appointments.module.ts` | Imports `AvailabilityModule` (it already exports `AvailabilityService`) |
| `test/booking.e2e-spec.ts` (new) | e2e tests |

## Transactions and tests

Her e2e tests give the API a transaction client that is rolled back at the end (`useRolledBack()` + `startApi(tx)`). In Prisma 7 a transaction client can still call `$transaction`: it opens a nested transaction (a savepoint). So `book()` simply calls `this.prisma.$transaction(work, { maxWait: 10_000, timeout: 10_000 })`, in production and in the tests. The longer times leave room for Neon waking up.

(A first version used an `inTransaction` helper for this. The code review of tasks 1–3 removed it, as it wasn’t needed.)

The "two requests at once" test can't run inside one rolled-back transaction (one connection runs one query at a time). It uses its own `PrismaService` with the real database: it creates its own fake doctor, patient, city and specialty (emails `@test.invalid`), sends two `POST /appointments` at the same moment, expects one 201 and one 409, and **deletes everything it created** in `finally` (appointments, notifications, availabilities, profiles, users, city, specialty).

## e2e tests (`test/booking.e2e-spec.ts`)

Rolled back, with a doctor who works Monday 09:00–12:00 (30-minute slots) on a date in 2030:
- A patient books a free slot: 201, `status: pending`, `endsAt` 30 minutes later, `nextStatuses: ['cancelled']`; the doctor gets the notification.
- Two patients may request the same slot (both 201).
- The same patient books the same slot twice: second is 409.
- The patient has a pending appointment with another doctor at an overlapping time: 409. A cancelled one doesn't count (201).
- A slot taken by a confirmed appointment: 409. A time not on the grid (09:10), outside the schedule (13:00), or in the past: 409.
- Unknown doctor and a `pending` (not verified) doctor: 404.
- A doctor tries to book: 403. A doctor who is also a patient books with their own profile: 403 "Vous ne pouvez pas prendre rendez-vous avec vous-même". A user with the `patient` role but no patient profile: 403.
- An appointment that only partly overlaps the patient’s other one (09:15–09:45 against 09:00–09:30): 409.
- Not logged in: 401.
- Invalid bodies: 400 (bad UUID, bad date, extra field).

Not rolled back: two requests at the same moment for the same patient: exactly one 201.

## Web (`apps/web/src/app/doctors/[id]/`)

On the doctor's public page, in Oumayma's "Créneaux libres" section.

- `free-slots.tsx`: each time becomes a `<button>` (it is a `<li>` label today). It takes a new prop `doctorName`. It uses `useAuth()`:
  - not logged in: a click goes to `/login?next=/doctors/<id>`;
  - logged in without the `patient` role: the times stay labels, with "Seuls les patients peuvent prendre rendez-vous.";
  - patient: a click selects the time (`aria-pressed`) and opens the confirmation box.
- `book-slot.tsx` (new, client): the box.
  - Text: "Demander un rendez-vous avec Dr {name}, {day} à {time} ({minutes} min) ? Le médecin doit confirmer votre demande."
  - "Annuler" closes it. "Confirmer" sends `POST /appointments` and shows "Envoi…" while waiting (the button is disabled).
  - Success: "Demande envoyée. Le Dr {name} doit la confirmer." (`role="status"`), and the slot list reloads.
  - 409: the API's message in the box (`role="alert"`), and the slot list reloads.
  - Other errors: "La demande n'a pas pu être envoyée. Réessayez."
- `page.tsx`: passes `doctorName` to `FreeSlots`.
- No new web type: the page does not read the answer, and Oumayma’s PR #8 adds appointment types to `lib/types.ts`.

There is no "my appointments" page here: that is `feature/patient-dashboard`.

**Risk:** Oumayma's draft PR #10 restyles the doctor pages, including `free-slots.tsx`. Whoever merges second keeps both changes. Noted in `CLAUDE.md`.

## Out of scope

- My appointments list and cancelling from a page (`feature/patient-dashboard`; the cancel route already exists).
- A reason or note with the request (no column for it).
- Rescheduling (`rescheduled_from_id` exists, but no feature uses it yet).
- Keeping the chosen slot across login.
- An exclusion constraint on the patient (would need a migration).

## Documentation to update

- `03-functional-requirements.md`: BK-1 to BK-6.
- `09-api-specification.md`: `POST /appointments`.
- `11-ui-ux.md`: the booking box and its states.
- `13-decision-log.md`: the decisions above.
- `CLAUDE.md`: status, NEXT TASKS, the PR #10 risk, session log.
