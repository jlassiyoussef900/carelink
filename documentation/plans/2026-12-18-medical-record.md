# Medical record: implementation plan

Spec: `documentation/specs/2026-12-18-medical-record-design.md`.

1. **Schema and migration**: enums `medical_entry_kind`, `entry_source`, `entry_status`, `allergy_severity`; tables `medical_entries` and `record_shares`; partial unique indexes in the migration SQL. Applied to a temporary Neon branch only (never the shared default branch before the merge).
2. **Schemas** (`medical-record.schemas.ts`): entry body as a union on `kind`, dates, share body. Unit tests.
3. **Service** (`medical-record.service.ts`): timeline, add, correct, remove, shares, the doctor's patient list and record, access checks, audit rows in the same transaction.
4. **Controllers**: `patients/me/record` and `doctors/me/patients`. Module in `app.module.ts`.
5. **e2e tests** (`test/medical-record.e2e-spec.ts`) on the Neon test branch.
6. **Seed**: Sami's entries and his share with Dr Amira.
7. **Web**: types; `/patient/record`; `/doctor/patients` and `/doctor/patients/[patientId]`; shared entry list and form; links.
8. **Checks and docs**: build, lint, unit, e2e, browser check; docs 03, 06, 07, 09, 10, 11, 13; `CLAUDE.md` (with the note to Oumayma about row 6).
