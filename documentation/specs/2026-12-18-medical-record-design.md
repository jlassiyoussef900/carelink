# Medical record: design

Date: 2026-12-18. Owner: Youssef. Branch: `feature/medical-record`. Row 3 of "Final product plan" in `CLAUDE.md` (master brief 5.1, 6.1, 8.2, 9.2, 9.3).

## Goal

A patient keeps their health record: conditions, allergies, vaccinations and consultation summaries, on one timeline. Each entry says who wrote it (the patient or a doctor) and when. The patient decides which doctors can see it.

## Decisions (Youssef, 2026-12-18)

- **The patient shares the record** with a doctor they have an appointment with, and can withdraw it at any time. Without a share a doctor sees nothing. Secretaries and admins never see it.
- **Consultation summaries are in the record** (row 3): the doctor writes one after a completed appointment, and the patient sees it. Oumayma's row 6 keeps the doctor's private notes and the list of follow-ups, and can reuse the summary.

## Data (one migration)

`medical_entries`, one table for every kind, so the timeline is one query:

| Column | |
|---|---|
| `patient_id` | The record it belongs to |
| `kind` | `condition`, `allergy`, `vaccination`, `consultation` |
| `title` | The condition, the substance, the vaccine, or the reason for the consultation |
| `details` | Free text (the summary of a consultation: diagnosis, advice) |
| `occurred_on` | Date of the event (start of a condition, date of a vaccine, day of the consultation) |
| `ended_on` | A condition that is over |
| `reaction`, `severity` | Allergy (`mild`, `moderate`, `severe`) |
| `dose` | Vaccination ("2e dose") |
| `appointment_id`, `follow_up_on` | Consultation: the completed appointment, and when to come back |
| `source` | `patient` or `doctor`: who wrote it |
| `author_id` | The user who wrote it |
| `status` | `current`, `replaced` (by a correction) or `entered_in_error` |
| `replaces_id` | On a correction: the entry it replaces (unique) |

At most one current summary per appointment (partial unique index).

`record_shares`: `patient_id`, `doctor_id`, `shared_at`, `revoked_at`. At most one open share per patient and doctor (partial unique index). Sharing again after a withdrawal adds a row, so the history stays.

## Rules

1. **Nothing is overwritten.** "Corriger" writes a new entry that replaces the old one (the old one becomes `replaced` and is kept). "Supprimer" marks it `entered_in_error`; it disappears from the timeline but stays in the database.
2. **Only the author** corrects or removes an entry: a patient can't change what a doctor wrote, a doctor can't change what the patient (or another doctor) wrote.
3. A patient adds conditions, allergies and vaccinations. A doctor with a share adds all four kinds.
4. A consultation summary needs a completed appointment of this doctor with this patient, and only one per appointment (409). Its date is the appointment's day.
5. Dates of events can't be in the future; a follow-up can.
6. A patient shares only with a doctor they have (or had) an appointment with that wasn't cancelled.
7. **Audit:** every read of a record by a doctor, every entry written, corrected or removed, and every share given or withdrawn writes one `audit_logs` row, in the same transaction.
8. A doctor without an open share gets 404, the same as for an unknown patient.

## API

Patient (`patient` role):
- `GET /patients/me/record?kind=` → `{ entries }`, current entries, newest first.
- `POST /patients/me/record` → the new entry (201).
- `POST /patients/me/record/:entryId/correction` → the new entry (201). Same body as adding, same kind.
- `DELETE /patients/me/record/:entryId` → 204. Marks it `entered_in_error`.
- `GET /patients/me/record/shares` → `{ shares, doctors }`: open shares, and the doctors the patient can share with.
- `POST /patients/me/record/shares` with `{ doctorId }` → 201. `DELETE /patients/me/record/shares/:doctorId` → 204.

Doctor (`doctor` role, with a profile):
- `GET /doctors/me/patients` → the patients who share their record with this doctor.
- `GET /doctors/me/patients/:patientId/record?kind=` → `{ patient, entries, toSummarize }` (`toSummarize`: this doctor's completed appointments with the patient that have no summary yet).
- `POST /doctors/me/patients/:patientId/record`, `POST .../record/:entryId/correction`, `DELETE .../record/:entryId`: as for the patient.

Entry: `{ id, kind, title, details, occurredOn, endedOn, reaction, severity, dose, appointmentId, followUpOn, source, author: { firstName, lastName } | null, corrected, createdAt, canChange }`. `canChange`: the person asking wrote it.

## Web (French, look of `doctor-theme.ts`)

- `/patient/record` "Mon dossier médical": filters (Tout, Maladies, Allergies, Vaccins, Consultations), the timeline with "Saisi par vous" or "Écrit par Dr …", "Corrigé" when it replaced an entry, "Corriger" and "Supprimer" on the patient's own entries, an add form, and "Partage avec mes médecins" ("Partager", "Retirer le partage"). Linked from the header and `/account`.
- `/doctor/patients` "Mes patients": the patients who shared their record. `/doctor/patients/[patientId]`: the record, add forms for the four kinds, "Rédiger le compte rendu" for each completed appointment without one. Linked from the doctor menu.
- Loading, empty, success and error states; changes announced to screen readers; the keyboard keeps its place.

## Tests

- Unit: the body schemas (kinds, dates in the future, follow-up).
- e2e: patient adds, corrects, removes; can't change a doctor's entry; doctor without a share 404, with a share reads (audit row) and writes; after withdrawal 404 again; secretary and admin get no access; sharing needs an appointment; one summary per appointment and only for a completed one of that doctor; the timeline hides replaced and removed entries.

## Demo data

Sami has an asthma condition and a vaccination written by himself, a penicillin allergy written by Dr Amira, and shares his record with Dr Amira.
