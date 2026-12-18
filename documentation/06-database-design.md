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
    users |o--o{ audit_logs : performs
    cities |o--o{ patient_profiles : "lives in"
    cities ||--o{ doctor_profiles : "works in"
    specialties ||--o{ doctor_profiles : practises
    doctor_profiles ||--o{ availabilities : "works during"
    doctor_profiles ||--o{ appointments : gives
    doctor_profiles ||--o{ doctor_secretaries : "is helped by"
    users ||--o{ doctor_secretaries : "works as secretary"
    patient_profiles ||--o{ appointments : books
    appointments |o--o| appointments : "rescheduled from"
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
```

`created_at` and `updated_at` are left out of the diagram.

## Design choices

- **Login is separate from profiles.** `users` holds the account. Medical roles add a `patient_profiles` or `doctor_profiles` row. One person can have several roles.
- **Roles are an enum plus `user_roles`**, not a `roles` table. The four roles are fixed in the code, so a table would only add a join.
- **Appointments point to profiles, not users.** The database then refuses an appointment whose "doctor" has no doctor profile.
- **Availability is a weekly pattern** in Tunis local time, stored as minutes after midnight. Free slots are calculated from it and from the booked appointments; they are not stored.
- **Rescheduling keeps history.** The old appointment stays with status `rescheduled`, and the new one points to it through `rescheduled_from_id`.
- **Medicines stand alone.** `medicines` has no link to patients or appointments, so nothing says who looked for what. Alternatives aren't stored: they are the rows with the same molecule, dosage and form. `search_text` is the brand and molecule in lower case without accents.
- **Secretaries are linked to doctors** in `doctor_secretaries`, many to many. They need no profile, because a name and an email are enough.
- **The waiting list isn't stored.** It is the appointments with status `checked_in`, sorted by `checked_in_at`.
- **One table for the whole medical record.** `medical_entries` holds conditions, allergies, vaccinations and consultation summaries, with a `kind` and a few columns that only some kinds use. The timeline is then one query. FHIR would split them (Condition, AllergyIntolerance, Immunization, Encounter); a mapping is easy later.
- **Medical entries are never overwritten.** A correction adds a row whose `replaces_id` points to the old one, which becomes `replaced`. A mistake becomes `entered_in_error`. `source` says whether the patient or a doctor wrote it (brief 8.2, rules 3 and 7).
- **Sharing is a history.** `record_shares` keeps every share; withdrawing sets `revoked_at`, sharing again adds a row.
- **Deleting:** an account with appointments can't be deleted (suspend it instead). Audit logs survive the deletion of their author.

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
| `npm run db:seed` | Add the fake data. Safe to repeat: it only rebuilds its own demo appointments |
| `npm run db:migrate` | Create a migration after changing `schema.prisma` |
| `npm run test:e2e -w api` | Test the rules above. Every test is rolled back |

**`db:migrate` can offer to reset the database, which deletes everything in it. We share one database, so answer no** and find out what differs first. To experiment, use a throwaway Neon branch (`neon checkout <name> --create`).

### Demo accounts

The password for all of them is `CareLink123!`. It is public, so these accounts must never exist on a site with real users.

| Role | Email |
|---|---|
| Admin | `admin@carelink.test` |
| Secretary | `secretary@carelink.test` (works for Dr Amira and Dr Karim) |
| Doctors | `dr.amira@`, `dr.karim@`, `dr.leila@`, `dr.nizar@carelink.test` (verified), `dr.rania@carelink.test` (waiting for verification) |
| Patients | `sami@`, `ines@`, `walid@`, `nour@carelink.test` |

Sami has a small medical record (asthma and a flu vaccine entered by himself, a penicillin allergy written by Dr Amira) and shares it with Dr Amira.

## Not modelled yet

- **Days off and holidays.** Doctors can only describe a usual week.
