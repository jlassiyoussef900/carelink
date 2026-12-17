## What it does

A logged-in patient requests an appointment on one of a doctor's free slots (`POST /appointments`). The request is `pending` until the doctor confirms it, and the doctor is notified.

- Only a real free slot can be requested: on the schedule, in the future, on the slot grid, and not taken by a confirmed appointment (checked with `AvailabilityService.getFreeSlots`).
- A patient can't hold two active appointments at the same time, with any doctor. The patient's row is locked (`SELECT … FOR UPDATE`) during the check and the insert, so two requests at the same moment give one 201 and one 409.
- A doctor can't book with their own profile (403). Messages are in French.
- On `/doctors/[id]`, the free times are buttons: logged out → login and back; patient → confirmation box (the keyboard focus moves to it); doctors and others see labels.

## Merge order

Built on `feature/appointment-lifecycle`. PR #6 (availability) and PR #7 (lifecycle) are merged, and `main` is merged into this branch, so this PR shows only the booking changes.

## Files of yours it touches (Oumayma)

- `apps/api/src/appointments/appointments.service.ts`: new `book()`; `AvailabilityService` is now injected.
- `apps/api/src/appointments/appointments.controller.ts` and `appointments.module.ts`: the `POST` route, imports `AvailabilityModule`.
- `apps/api/test/appointments.e2e-spec.ts`: the extra constructor argument.
- `apps/web/src/app/doctors/[id]/free-slots.tsx`: times become buttons. PR #10 changes this file too; whoever merges second keeps both changes.

## How it was tested

- `npm run build`, `npm run lint`, `npm test` (82), `npm run test:e2e -w api` on Neon (115).
- Booking e2e tests: pending request and notification, two patients on one slot, same patient twice, overlap with another doctor (full and partial), cancelled ones don't count, taken / off-grid / outside / past times, unknown and unverified doctor, no patient profile, own doctor profile, invalid bodies, not logged in.
- Two requests at the same moment run on the real database and delete what they created. Without the lock the test failed 4 times out of 4.
- Browser check by Youssef: login and back, select, cancel, send, same time again refused, doctor sees labels.

Docs: 03, 09, 11 and 13; spec `documentation/specs/2026-12-17-booking-design.md`, plan `documentation/plans/2026-12-17-booking.md`.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
