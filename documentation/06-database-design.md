# Database design

PostgreSQL, hosted on Neon and accessed through Prisma 7.

| What | Where |
|---|---|
| Models | `apps/api/prisma/schema.prisma` |
| SQL that creates the tables | `apps/api/prisma/migrations/` |
| Fake demo data | `apps/api/prisma/seed.ts` |
| Client used by the API | `PrismaService` in `apps/api/src/prisma/` |
| Tests of the rules below | `apps/api/test/database.e2e-spec.ts` |

## ER diagram

```mermaid
erDiagram
    users ||--o{ user_roles : has
    users ||--o| patient_profiles : "may be"
    users ||--o| doctor_profiles : "may be"
    users ||--o{ notifications : receives
    users |o--o| photos : shows
    users ||--o{ password_resets : asks
    users |o--o{ audit_logs : performs
    cities |o--o{ patient_profiles : "lives in"
    cities ||--o{ doctor_profiles : "works in"
    specialties ||--o{ doctor_profiles : practises
    doctor_profiles ||--o{ availabilities : "works during"
    doctor_profiles ||--o{ appointments : gives
    doctor_profiles ||--o{ doctor_secretaries : "is helped by"
    users ||--o{ doctor_secretaries : "works as secretary"
    patient_profiles ||--o{ appointments : books
    patient_profiles ||--o{ family_links : "is helped through"
    users ||--o{ family_links : "helps through"
    appointments |o--o| appointments : "rescheduled from"
    cities ||--o{ pharmacies : "is in"
    pharmacies ||--o{ pharmacy_hours : "opens during"
    pharmacies ||--o{ pharmacy_duties : "is on duty during"
    pharmacies ||--o{ pharmacy_stock : has
    medicines ||--o{ pharmacy_stock : "is stocked as"
    pharmacies ||--o{ pharmacy_staff : employs
    users ||--o{ pharmacy_staff : "works as pharmacist"
    patient_profiles ||--o{ stock_alerts : "waits for"
    medicines ||--o{ stock_alerts : "is awaited in"

    patient_profiles ||--o{ treatments : takes
    medicines |o--o{ treatments : "is linked to"
    treatments ||--o{ treatment_intakes : "has doses marked"

    patient_profiles ||--o{ medical_entries : "has in their record"
    users |o--o{ medical_entries : writes
    appointments |o--o{ medical_entries : "summarised in"
    medical_entries |o--o| medical_entries : corrects
    patient_profiles ||--o{ record_shares : shares
    doctor_profiles ||--o{ record_shares : "is shown"
    medical_entries {
        uuid id PK
        uuid patient_id FK
        medical_entry_kind kind
        text title
        date occurred_on
        entry_source source
        uuid author_id FK
        entry_status status
        uuid replaces_id FK
        uuid appointment_id FK
    }
    record_shares {
        uuid id PK
        uuid patient_id FK
        uuid doctor_id FK
        timestamptz shared_at
        timestamptz revoked_at
    }
    appointments |o--o{ notifications : "is about"

    users {
        uuid id PK
        text email UK "lowercase"
        text password_hash
        text first_name
        text last_name
        text phone
        user_status status
    }
    user_roles {
        uuid user_id PK, FK
        role role PK
    }
    patient_profiles {
        uuid id PK
        uuid user_id FK, UK
        date date_of_birth
        int city_id FK
    }
    doctor_profiles {
        uuid id PK
        uuid user_id FK, UK
        int specialty_id FK
        int city_id FK
        text license_number UK
        verification_status verification_status
        text bio
        text clinic_address
        language[] languages
        consultation_type[] consultation_types
    }
    cities {
        int id PK
        text name
        text name_ar
        text governorate
    }
    specialties {
        int id PK
        text name UK
        text name_ar
    }
    availabilities {
        uuid id PK
        uuid doctor_id FK
        smallint weekday "1 = Monday"
        smallint start_minute "540 = 09:00"
        smallint end_minute
        smallint slot_minutes
    }
    doctor_secretaries {
        uuid doctor_id PK, FK
        uuid secretary_id PK, FK "a user"
    }
    appointments {
        uuid id PK
        uuid patient_id FK
        uuid doctor_id FK
        timestamptz starts_at
        timestamptz ends_at
        appointment_status status
        timestamptz checked_in_at "orders the waiting list"
        uuid rescheduled_from_id FK, UK
    }
    notifications {
        uuid id PK
        uuid user_id FK
        uuid appointment_id FK
        notification_type type
        text content
        timestamptz read_at
    }
    audit_logs {
        uuid id PK
        uuid actor_id FK
        text action
        text resource_type
        text resource_id
        text purpose
    }
    treatments {
        uuid id PK
        uuid patient_id FK
        uuid medicine_id FK "optional"
        text name
        text dose "the patient's text"
        int_array times "minutes in Tunis"
        date start_date
        date end_date
        int units_left
        int units_per_dose
        timestamptz reminded_until
        timestamptz refill_notice_at
        timestamptz stopped_at
    }
    treatment_intakes {
        uuid id PK
        uuid treatment_id FK
        timestamptz scheduled_at
        intake_status status "taken or missed"
    }
    photos {
        uuid id PK
        text mime_type
        bytea data
    }
    password_resets {
        text token_hash PK
        uuid user_id FK
        timestamptz expires_at
    }
    family_links {
        uuid id PK
        uuid patient_id FK "who is helped"
        uuid member_id FK "the user who helps"
        family_link_kind kind "guardian or caregiver"
        family_relationship relationship
        family_link_status status "pending, active or ended"
        boolean can_appointments
        boolean can_treatments
        boolean can_record
        timestamptz accepted_at
        timestamptz ended_at
    }
```

`created_at` and `updated_at` are left out of the diagram.

## Design choices

- **Login is separate from profiles.** `users` holds the account. Medical roles add a `patient_profiles` or `doctor_profiles` row. One person can have several roles.
- **Roles are an enum plus `user_roles`**, not a `roles` table. The five roles (patient, doctor, secretary, admin, pharmacist) are fixed in the code, so a table would only add a join.
- **Appointments point to profiles, not users.** The database then refuses an appointment whose "doctor" has no doctor profile.
- **Availability is a weekly pattern** in Tunis local time, stored as minutes after midnight. Free slots are calculated from it and from the booked appointments; they are not stored.
- **Rescheduling keeps history.** The old appointment stays with status `rescheduled`, and the new one points to it through `rescheduled_from_id`.
- **Treatments belong to the patient.** `treatments.times` holds minutes after midnight in Tunis (1 to 6 of them), and `dose` is the patient's text from the prescription: nothing in the database computes a dose. A dose is stored only once the patient says something about it, in `treatment_intakes` (unique per treatment and moment). `reminded_until` is the last dose reminded, so a reminder is sent once; `refill_notice_at` does the same for the "running out" notice. Checks: 1 to 6 times between 0 and 1439, end not before start, units not negative, 1 to 20 units per dose. A linked medicine that is deleted leaves the treatment, unlinked.
- **Medicines stand alone.** `medicines` has no link to patients or appointments, so nothing says who looked for what. Alternatives aren't stored: they are the rows with the same molecule, dosage and form. `search_text` is the brand and molecule in lower case without accents.
- **Doctor calendar:** `doctor_time_off` (first and last day, an optional reason; a constraint refuses two overlapping periods of one doctor), `consultation_notes` (one per appointment, the doctor's private text, an optional follow-up day and when it was done). Checks: last day not before the first, at most a year, note length, a done follow-up needs a day.
- **Documents:** `documents` (name, category, date, type, size, the AI text and when it was read and checked), `document_contents` (the bytes, apart, so lists never load them; kept in the database so both of us see the same files on Neon), `document_shares` (one row per document and doctor, withdrawn with `revoked_at`). Checks: name length, 1 byte to 5 MB, only PDF, JPEG, PNG and WebP, a checked text needs a text.
- **Reminders:** `appointments.reminded_day_at` and `reminded_soon_at` record the reminders already sent, so each goes out once even with two APIs running (a guarded `updateMany`). Notification type `slot_freed`.
- **Waiting room:** no new table. `appointments.started_at` and `completed_at` are set by the lifecycle and give today's real consultation lengths for the estimate; a check refuses an end before the start. Notification types `queue_next` and `queue_turn`.
- **Pharmacies:** hours are a weekly pattern in minutes after midnight, Tunis time, like availability; a night past midnight is two rows (20:00–24:00, then 00:00–08:00 the next day). Duties are real moments (`timestamptz`), at most 24 hours, and a constraint refuses two overlapping duties of one pharmacy. `pharmacy_stock` is what one pharmacy says about one medicine; no row means it said nothing. It is separate from the national `medicines.stock`. Pharmacists are linked to pharmacies in `pharmacy_staff`, many to many, and need no profile.
- **Secretaries are linked to doctors** in `doctor_secretaries`, many to many. They need no profile, because a name and an email are enough.
- **The waiting list isn't stored.** It is the appointments with status `checked_in`, sorted by `checked_in_at`.
- **One table for the whole medical record.** `medical_entries` holds conditions, allergies, vaccinations and consultation summaries, with a `kind` and a few columns that only some kinds use. The timeline is then one query. FHIR would split them (Condition, AllergyIntolerance, Immunization, Encounter); a mapping is easy later.
- **Medical entries are never overwritten.** A correction adds a row whose `replaces_id` points to the old one, which becomes `replaced`. A mistake becomes `entered_in_error`. `source` says whether the patient or a doctor wrote it (brief 8.2, rules 3 and 7).
- **Sharing is a history.** `record_shares` keeps every share; withdrawing sets `revoked_at`, sharing again adds a row.
- **Family:** a child is a `users` row without email and password, with the `patient` role and a patient profile, so every page that shows a patient works unchanged. `family_links` says who helps whom. Ended links stay as history. Notification types `family_invitation` and `family_update`.
- **Deleting an account keeps the row.** The appointments point to it, so `users` stays with status `deleted`, the name "Compte supprimé" and no email, phone, password or photo. The email can then be used again. Audit logs survive.
- **Photos:** `photos` holds the bytes, and `users.photo_id` points to it. A new photo gets a new id, which is enough to know whether there is one, without reading it.
- **Password links:** `password_resets` keeps only the SHA-256 of the token, and a link is deleted when it is used. `users.sessions_valid_from` refuses login tokens issued before a password reset.

## Laboratories (migration `20261219240000_labs`)

`labs` (name, city, address, phone), `lab_staff` (lab, user), `lab_services` (lab, name, price in millimes, delay in days) and `lab_patient_links` (lab, patient, `allowed_at`, `withdrawn_at`: withdrawn, never deleted). `documents.lab_id` says which lab sent a document (set to null if the lab is deleted). New role `lab`, new notification type `lab_result`.

## Clinics and hospitals (migration `20261223180000_clinics`)

`clinics` (name, kind, city, address, phone, presentation), `clinic_staff` (clinic, user), `clinic_departments` (clinic, name, services) and `clinic_doctors` (clinic, doctor, department or null, `invited_at`, `accepted_at`: null while the invitation waits). Refusing, leaving or being removed deletes the row; the audit log keeps the trace. Deleting a department sets it to null for its doctors. New role `clinic`, new notification types `clinic_invitation` and `clinic_update`.

| Rule in the database | Why |
|---|---|
| `clinic_doctors_one_clinic_key`: one row per doctor where `accepted_at` is set | One clinic at a time, even when two are accepted at the same moment |
| `clinic_departments_name_key` | Two departments of one clinic can't have the same name, whatever the capitals |
| `clinics_check`, `clinic_departments_check` | Names and texts are not empty and not too long |

## Health expenses (migration `20261220090000_expenses`)

`expenses`: `patient_id` (who paid), `child_id` (for which child, or null), `document_id` (the invoice, set to null if it is deleted), `spent_on`, `category`, `payee`, `amount_millimes`, and the reimbursement: `status`, `sent_on`, `reimbursed_on`, `reimbursed_millimes`. Amounts are whole millimes, so totals are exact. New document category `invoice`.

## Stock alerts (migration `20261220180000_stock_alerts`)

`stock_alerts`: `patient_id`, `medicine_id`, `created_at`; the primary key (patient, medicine) gives one alert per medicine, and an index on the medicine finds who waits. Both links delete the alert with them. A row is deleted when its notice is sent (`DELETE ... RETURNING` in the transaction that saves the pharmacy's stock, so two pharmacies can't send the same notice) or when the patient stops waiting. New notification type `stock_back` and `notifications.medicine_id` (set to null if the medicine is deleted); a check allows a medicine only on a `stock_back` notice. Only additions.

## Rules enforced by the database

These hold even if the API has a bug or two requests arrive at the same moment.

| Constraint | Rule |
|---|---|
| `appointments_no_doctor_overlap` | A doctor's accepted appointments can't overlap |
| `appointments_ends_after_start` | An appointment ends after it starts |
| `availabilities_no_overlap` | A doctor's working periods can't overlap on the same weekday |
| `availabilities_valid_weekday`, `_period`, `_slot` | Weekday is 1 to 7, the period is within one day, and a slot fits in it |
| `users_email_lowercase` | Emails are stored in lowercase |
| `medical_entries_one_summary_per_appointment` | At most one current consultation summary per appointment (partial unique index) |
| `medical_entries_appointment_only_for_consultation`, `_consultation_by_doctor` | Only a consultation points to an appointment, and only a doctor writes one |
| `record_shares_one_open_share` | At most one open share per patient and doctor (partial unique index) |
| `doctor_profiles_consultation_types_check` | A doctor has at least one consultation type |
| `photos_type_check`, `photos_size_check` | A photo is a JPEG, PNG or WebP, of 2 MB at most |
| `users_login_check` | An email and a password are stored together, or neither |
| `family_links_open_key`, `family_links_guardian_key` | One open link per patient and helper, one guardian per patient (partial unique indexes) |
| `family_links_some_access_check`, `_guardian_check`, `_ended_check` | A link opens at least one area; a guardian has all three and is never pending; an ended link has a date |
| `labs_check`, `lab_services_check`, `lab_services_name_key` | A lab has a name and an address; a price is 0 to 10,000 dinars (kept in millimes), a delay 0 to 60 days; two services of one lab can't have the same name |
| `expenses_amounts_check`, `expenses_status_check`, `expenses_dates_check`, `expenses_child_check` | An amount is above zero and the refund at most the amount; a refund has the status `reimbursed`, its amount and its date, and no other status has them; sent after paid, reimbursed after sent; the child isn't the person who paid |
| `lab_patient_links_check`, `documents_lab_check` | A withdrawal comes after the allow; a document sent by a lab is always a lab result |

### No double-booking

"Accepted" means `confirmed`, `checked_in`, `in_progress` or `completed`. This is a PostgreSQL *exclusion constraint*: it compares time ranges, so it also catches partial overlaps (09:00–09:30 against 09:15–09:45), which a unique index on the start time would miss.

`pending` requests **may** overlap: several patients can ask for the same slot and the doctor confirms one. `cancelled`, `no_show` and `rescheduled` appointments free the slot.

**For the booking and lifecycle features:** don't check first and then write, because two requests can both pass the check. Write, then turn this error into a `409 Conflict`:

```ts
import { isOverlapError } from '../prisma/errors.js';

catch (error) {
  if (isOverlapError(error)) throw new ConflictException('This slot was just taken');
  throw error;
}
```

## Dates and times

Timestamps are `timestamptz`, stored in UTC and shown in `Africa/Tunis` (UTC+1 all year). Prisma sends times without an offset, so the migration sets the database role's time zone to UTC. Without that, appointments would shift by the server's offset.

## Working with the database

Run from the repo root, after `neon init` has created `.env.local`.

| Command | Use |
|---|---|
| `npm run db:deploy` | Apply the migrations that your database is missing. Never deletes data |
| `npm run db:seed` | Add the fake data. Safe to repeat: it rebuilds the demo appointments, and removes every other appointment between a demo patient and a demo doctor, with its consultation summary, so a rehearsal leaves nothing behind |
| `npm run db:migrate` | Create a migration after changing `schema.prisma` |
| `npm run test:e2e -w api` | Test the rules above, 4 test files at a time. Tests are rolled back, except the few that need two real transactions at once: they delete what they create |

**`db:migrate` can offer to reset the database, which deletes everything in it. We share one database, so answer no** and find out what differs first. To experiment, use a throwaway Neon branch (`neon checkout <name> --create`).

### Demo accounts

The password for all of them is `CareLink123!`. It is public, so these accounts must never exist on a site with real users.

| Role | Email |
|---|---|
| Admin | `admin@carelink.test` |
| Secretary | `secretary@carelink.test` (works for Dr Amira and Dr Karim) |
| Doctors | `dr.amira@`, `dr.karim@`, `dr.leila@`, `dr.nizar@carelink.test` (verified), `dr.rania@carelink.test` (waiting for verification) |
| Pharmacist | `pharmacie@carelink.test` (works at Pharmacie Centrale, Tunis) |
| Laboratory | `labo@carelink.test` (Laboratoire Démo Pasteur, Tunis; Sami allows it, and it sent his invented blood test) |
| Clinic | `clinique@carelink.test` (Clinique Démo Les Jasmins, Tunis; Dr Amira belongs to it, Dr Karim has an invitation waiting) |
| Patients | `sami@`, `ines@`, `walid@`, `nour@carelink.test`; `patient1@` to `patient8@carelink.test` only fill the past months |

The last three months have about 330 invented past appointments with the four verified doctors, so the admin statistics have something to show.

Sami has a small medical record (asthma and a flu vaccine entered by himself, a penicillin allergy written by Dr Amira) and shares it with Dr Amira.

Nobody waits for a medicine in the demo data, and no demo pharmacy has Salbudemo 100 µg, so Sami can press "Me prévenir quand il revient" and the pharmacist can put it back. Running the seed again deletes the demo patients' alerts and `stock_back` notices.

Sami has four invented expenses (one for Lina) and an invoice. Running the seed again replaces all of Sami's expenses.

Sami is the guardian of Lina, an invented child of 8 who can't log in, and helps Ines with her appointments and treatments, but not her record.
