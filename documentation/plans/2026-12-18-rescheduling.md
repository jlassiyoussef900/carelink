# Rescheduling: implementation plan

Spec: `documentation/specs/2026-12-18-rescheduling-design.md`.

1. **Rules**: `canReschedule()` in `transitions.ts`, with unit tests.
2. **API**: `rescheduleSchema`; `AppointmentsService.reschedule()` (locks: the appointment and the patient `FOR UPDATE`, the doctor `FOR SHARE` for a request or `FOR NO KEY UPDATE` for a staff move); `saveStatus()` accepts a move request, unlinks a refused one, and closes a waiting move when the old appointment leaves `confirmed`; `closeOtherRequests()` unlinks; the view gets `canReschedule`, `movedFrom`, `pendingMove`. Route in `AppointmentsController`.
3. **Notifications**: the event gets `move`; four messages in `appointment-notifications.ts`.
4. **e2e tests**: `apps/api/test/rescheduling.e2e-spec.ts`.
5. **Web**: types; a shared slot picker; "Déplacer" on the patient page and the dashboards; the notes.
6. **Checks and docs**: build, lint, unit, e2e on Neon, browser check; docs 03, 08, 09, 11, 13; `CLAUDE.md`.
