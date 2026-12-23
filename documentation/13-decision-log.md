# Decision log

_To be written. See documentation/README.md for the owner._

| Date | Decision | Why |
|---|---|---|
| 2026-12-15 | Modular monolith (one NestJS app) | Two students, 9 days: least operational complexity |
| 2026-12-15 | npm workspaces (not pnpm/Turborepo) | Already installed, no extra tooling needed |
| 2026-12-15 | Web + API first, mobile optional | Fits the deadline; mobile is a bonus feature |
| 2026-12-15 | Removed `@nestjs/observe` added by the Nest generator | It sends telemetry to a third party; not needed and conflicts with our privacy rules |
| 2026-12-15 | Feature branches + cross-reviewed PRs | Professor must see both teammates' commits and branches |
| 2026-12-15 | Hosted Neon PostgreSQL instead of local Docker | No Docker/PostgreSQL on Youssef's PC; nothing to install, both of us can reach the same database |
| 2026-12-15 | Prisma 7, not 8 | npm's `latest` tag for Prisma is an 8.0 release candidate without the `migrate` commands we use. Keep `prisma`, `@prisma/client` and `@prisma/adapter-pg` on 7.x |
| 2026-12-15 | Double-booking blocked by a PostgreSQL exclusion constraint | Holds when two requests arrive together, and catches partial overlaps |
| 2026-12-15 | Pending requests may overlap | Fits request-and-confirm: the doctor chooses which one to accept |
| 2026-12-15 | Roles are an enum plus `user_roles`, no `roles` table | Four fixed roles; a table would only add a join |
| 2026-12-15 | API and Prisma both read the root `.env.local` | `neon init` writes it there; one file instead of two copies |
| 2026-12-16 | Requests are validated with Zod schemas | Built into NestJS 12 (`StandardSchemaValidationPipe`); the type comes from the schema, so there is no separate DTO class |
| 2026-12-16 | A new licence number or specialty cancels the verification | The admin approved those exact details |
| 2026-12-16 | Doctors edit `/doctors/me`, never `/doctors/:id` | The profile comes from the logged-in user, so nobody can edit someone else's |
| 2026-12-16 | Login token in an httpOnly cookie, Bearer header also accepted | JavaScript can't read the cookie, so XSS can't steal it; Bearer keeps the optional mobile app possible |
| 2026-12-16 | One 24-hour JWT, user reloaded on every request | Simple for the MVP; suspensions and role changes apply at once. Refresh tokens are an idea for later |
| 2026-12-16 | Patients and doctors self-register; admin and secretary don't | Doctor profile details belong to feature/doctor-profiles; staff accounts are created by an admin |
| 2026-12-16 | `@nestjs/jwt` + our own guards, not `@nestjs/authentication` | Its hasher is scrypt while the seed uses argon2id; it needs refresh-token stores we don't use; brand-new 1.0 |
| 2026-12-16 | Global `SessionGuard` that sets `request.user` but never refuses | Lets the doctor profile routes use `@CurrentUser('doctor')` with no extra guard, while public routes stay public |
| 2026-12-16 | Keep argon2's default cost even though login takes ~0.25–1 s | Security over speed; lowering it would only affect new passwords anyway |
| 2026-12-16 | Auth bodies use class-validator for now, the doctor routes use Zod | Auth was written before the Zod decision. Both pipes run side by side; to agree whether to move auth to Zod |
| 2026-12-16 | Doctor search page in French | Same language as the profile pages it links to; specialty names are French |
| 2026-12-16 | Search by city, the dropdown grouped by governorate | Matches the MVP wording; the grouping shows the governorate without a second filter |
| 2026-12-16 | Every word must be in the first or last name; accents not ignored | No schema change; accent-insensitive search would need the `unaccent` extension |
| 2026-12-16 | Search page rendered on the server, filters in the URL | Shareable links, back button, works without JavaScript |
| 2026-12-16 | We escape `%` and `_` before Prisma's `contains` | Prisma 7 passes them to LIKE as wildcards (checked); otherwise `%` would list everyone |
| 2026-12-16 | Free slots are calculated, not stored | They always match the doctor's week and appointments, with nothing to keep in sync |
| 2026-12-16 | One appointment length for a doctor's whole week | Simple to understand; the database can already store one per period if we need it |
| 2026-12-16 | Appointment steps are one table, not `if` checks | One place for the rules; pages get their buttons from the same table |
| 2026-12-16 | One route changes the status, instead of one per action | The state machine already decides what is allowed |
| 2026-12-16 | Notifications listen to an event | The appointment code doesn't depend on them, and a failed notification doesn't undo the change |
| 2026-12-17 | **Proposed, waiting for Youssef:** the doctor adds secretaries by email, and a secretary can work for several doctors | The doctor decides who sees their patients, and real secretaries often serve a shared clinic |
| 2026-12-17 | A secretary can confirm, cancel and check in, but not start or complete a consultation | The front desk is their job, the consultation is the doctor's |
| 2026-12-17 | The waiting list follows arrival, not appointment time | It shows who is really there, and the doctor still chooses whom to call |
| 2026-12-17 | Saving a week locks the doctor's row | Two saves at the same moment kept both weeks. Now the second waits and replaces the first |
| 2026-12-17 | Booking is built on Oumayma's `appointments` module, from her lifecycle branch | One module and one state machine for appointments; she asked for it |
| 2026-12-17 | Booking creates a `pending` request that the doctor confirms | Request-and-confirm, as the schema and the lifecycle already assume |
| 2026-12-17 | A patient can't hold two active appointments at the same time, with any doctor | Stops double clicks and impossible schedules |
| 2026-12-17 | That rule is enforced by locking the patient's row, not by a new constraint | No migration while Oumayma has one open; only one patient's requests wait |
| 2026-12-17 | Booking messages in French | The page shows them as they are; the doctor pages are in French |
| 2026-12-17 | Booking calls `$transaction` directly, no helper | In Prisma 7 a transaction inside the e2e tests' transaction becomes a savepoint, so the same code runs in both |
| 2026-12-17 | Confirming a request cancels the other requests for that time | They can never be confirmed, and they stop the patient from booking another doctor at that hour. Proposed by Youssef |
| 2026-12-17 | One label, "Annulé", for every cancelled appointment on the patient's page | The database keeps only the status, not who cancelled or why; the notification gives the reason. No migration |
| 2026-12-17 | The patient's page has two lists: upcoming, and the last 20 others | Enough for a patient and the demo; no paging |
| 2026-12-17 | `GET /patients/me/appointments` mirrors `GET /doctors/me/dashboard` | The server decides the split, so the page stays simple |
| 2026-12-17 | The patient's page uses the doctor pages' look | Patients book on `/doctors/[id]`, which already has it; one look in one visit |
| 2026-12-17 | A booking checks the time again under a shared lock on the doctor's row | A confirmation in the same instant could leave a request that nobody can confirm. Bookings don't wait for each other |
| 2026-12-17 | On your own appointment you are the patient, whatever your job is | A secretary who books with their own doctor could confirm their own request |
| 2026-12-17 | Admin: add specialties and cities, no rename or delete | Doctors use them; deleting is refused by the database and renaming isn't needed for the demo |
| 2026-12-17 | Suspending a doctor doesn't cancel their appointments | They disappear from search and can't be booked; cancelling automatically would send many messages. Known limit |
| 2026-12-17 | An admin can't suspend themselves | So there is always an admin who can undo a mistake |
| 2026-12-17 | Every admin change writes one `audit_logs` row in the same transaction | The master brief asks for logged admin access; never a change without its row or the reverse |
| 2026-12-17 | The doctor search reads the count and the page with `Promise.all`, not `$transaction([...])` | The array form ran outside the e2e test transaction, so tests couldn't see their own rows. Same as the patient dashboard |
| 2026-12-17 | CareLink gets a "Médicaments" part (Oumayma's proposal, agreed by both) | Medicine shortages are a real problem in Tunisia, and it is what makes CareLink different |
| 2026-12-17 | Invented brands with real molecules | A wrong stock next to a real brand could mislead a patient |
| 2026-12-17 | An alternative has the same molecule, the same dosage and the same form | Anything else is a decision for a doctor |
| 2026-12-17 | We no longer stop at the MVP: we aim at the final product of the master brief, one agreed part at a time. Medicines (#13) and the prescription scan (#14) go in | Decided by Youssef; Oumayma wanted them in, as medicine shortages are what makes CareLink different |
| 2026-12-17 | `npm run db:seed` restores the demo state: demo doctors get back their verification, demo accounts become active again | The admin page can change demo data, and the e2e tests rely on the seed (Dr Rania stays pending) |
| 2026-12-18 | Group 1 of the final product plan first; group 2 only if time is left. Oumayma's rows start with treatments and pharmacies | The medicine chain is what makes CareLink different; 17 features in 5 days is too many to test well (Oumayma) |
| 2026-12-18 | Rescheduling keeps a confirmed time until the move is accepted (Youssef) | A patient never ends up with no appointment because a move was refused |
| 2026-12-18 | A move is a new appointment linked to the old one (`rescheduled_from_id`), not a change of time | The history keeps both times, and the old one keeps its slot until the move is accepted. No migration needed |
| 2026-12-18 | The clinic moves a confirmed appointment at once; a request can only be moved by its patient | The clinic answers requests; moving one for the patient would hide what they asked for |
| 2026-12-18 | A pharmacy's own stock is kept apart from the national stock of a medicine | The national status is invented reference data; what one pharmacy says is a different fact, and mixing them would hide shortages |
| 2026-12-18 | A pharmacist enters their own duties; the admin creates pharmacies and pharmacist accounts | In Tunisia duties are assigned to pharmacies, which know them; anyone signing up as a pharmacist could change stock |
| 2026-12-18 | Nights past midnight are two ranges of hours; a duty is one span of at most 24 hours | Same model as the doctors' weekly availability; duties are dates, not a weekly pattern |
| 2026-12-18 | A treatment's dose is the patient's text from the prescription; CareLink never computes or suggests one | The master brief: the system must not prescribe or change dosage |
| 2026-12-18 | Treatment reminders run on a one-minute timer started in `main.ts`, not on a scheduling package | No new dependency, and tests call `sendDue()` directly instead of waiting |
| 2026-12-18 | A "running out" warning only when the treatment goes on longer than the medicine left | A treatment that ends first needs no refill |
| 2026-12-18 | The waiting-room order is the arrival order (`checked_in_at`), the same as the clinic's waiting list | One order everywhere; the estimate says the doctor may take patients in another order |
| 2026-12-18 | The estimate uses today's real consultation lengths once there are two, otherwise the booked length | Real lengths are better, but one consultation alone says too little |
| 2026-12-18 | Appointment reminders 24 hours and 2 hours before; only the second when it is already that close | Two notices at once would be noise |
| 2026-12-18 | A freed time is offered to the doctor's patients booked later (14 days, 10 patients at most), not to everyone | Only they can come earlier by moving; telling everyone would be spam |
| 2026-12-18 | Documents are kept in the database (`bytea`), 5 MB and 50 per patient at most | We have no file storage service, and both of us must see the same files on the shared Neon database |
| 2026-12-18 | The AI reads a document's text only on the patient's request, and the text stays "à vérifier" until the patient checks it | Brief 6.3: text read by AI is marked as such; the patient decides what is sent to the AI |
| 2026-12-18 | Days off are periods of days (first and last day), and the free slots leave them out; appointments already booked stay | A doctor knows best which patients to move; cancelling them all at once would hurt patients. The doctor is told how many there are |
| 2026-12-18 | A consultation note is private to its doctor and kept apart from the medical record (#23) | The record is the patient's; a doctor's working notes are not shared without a decision on it. A summary for the patient belongs to #23 |
| 2026-12-18 | The doctor's patient list shows only the name, the number of consultations, the last one and the next appointment | Brief 5.2: "minimum necessary information" |
| 2026-12-18 | A doctor sees a medical record only after the patient shares it, and the patient can withdraw it (Youssef) | The brief: a doctor role doesn't authorize every record; access needs consent and can be revoked |
| 2026-12-18 | Consultation summaries are part of the medical record; the doctor's private notes stay in row 6 (Youssef) | The patient should read what the doctor concluded; private notes are the doctor's own |
| 2026-12-18 | One `medical_entries` table with a `kind`, not one table per kind | One query for the timeline, one set of rules for corrections and access |
| 2026-12-18 | Corrections add a row and mark the old one `replaced`; removals mark `entered_in_error`; only the author changes an entry | Brief 8.2 rule 7: corrections are traceable, history isn't overwritten |
| 2026-12-18 | The doctor's records are one page (`/doctor/patients`), not `/doctor/patients/[patientId]` | The doctor menu reads the path outside `<Suspense>`, which breaks the build on a dynamic route (as in #14) |
| 2026-12-18 | The medical record migration was tested on a temporary Neon branch (`test-medical-record`, expires 25 December) | The shared database gets a migration only after its PR is merged |
| 2026-12-19 | The page of records shared with a doctor is called "Dossiers partagés", not "Mes patients" | `/doctor/follow-ups` already has a "Mes patients" list with other people in it: every patient, not only those who share |
| 2026-12-19 | A child is a user without email and password, not a separate table (Youssef) | Booking, the doctor and secretary pages, treatments and the record work for a child unchanged |
| 2026-12-19 | One access per area for adult family members, all closed at first (Youssef) | Brief 5.1: limited and revocable access. Helping with appointments is no reason to read the record |
| 2026-12-19 | One global guard replaces the user of the request; routes must say they accept it | The rule is in one place, and a route nobody thought about refuses instead of acting on the wrong person |
| 2026-12-19 | A child's profile with appointments, treatments or a record can't be deleted | Health data is never deleted by accident |
| 2026-12-19 | Not built: documents for a family member, two parents for one child, handing the profile over at 18 | Time. They are listed in the spec and go to the report as future work |
| 2026-12-19 | Deleting an account removes the identity and keeps the history, under "Compte supprimé" (Youssef) | A doctor must keep a correct list of past consultations; the patient keeps the right to disappear from it by name |
| 2026-12-19 | Only patient accounts can be deleted by their owner | Closing a doctor's or secretary's account affects other people, so the administration does it |
| 2026-12-19 | Password links show on a development page, kept in memory | We have no email service, and the links must not be readable in the database we share |
| 2026-12-19 | The browser crops the photo to a small square before sending it | Small files in the database, no image library in the API, and the place written by a phone is left out |
| 2026-12-19 | Real medicines, pharmacies and doctors wait until after the project (Youssef) | No public file with clear terms of reuse was found, and real doctors with invented bookings would mislead people |
| 2026-12-19 | "Au cabinet" and "À domicile" are information and a search filter, not a choice when booking (Youssef) | Choosing it when booking changes booking, moving and the calendar, and needs an address and travel time; building stops on 22 December |
| 2026-12-19 | The next free time is calculated at each search, not stored | It can never disagree with the booking page. With thousands of doctors it should be stored |
| 2026-12-19 | French on every page, with one light look (Youssef) | Patients and doctors in Tunisia use it; most pages ignored dark mode, which gave a black header above a light page, and error texts that were hard to read |
| 2026-12-19 | Every route is validated with Zod; class-validator is removed | One way to write rules, agreed by both |
| 2026-12-19 | A night saved as two ranges (until 24:00, from 00:00 the next day) shows its real closing time | The pharmacist enters a night in two parts; the patient needs to know it stays open until the morning |
| 2026-12-19 | The admin's history never says which patient, and names only professionals at work (Youssef) | Who sees which doctor is already health information, and the admin doesn't need it to notice unusual activity |
| 2026-12-19 | Statistics are calculated at each visit, not stored | They can't disagree with the data, and it is fast at our size |
| 2026-12-19 | A lab sends a result only to a patient who allowed it, and can't read it back (Oumayma) | Brief 5.6 and our rule that health data is seen only by the people the patient allows; the result becomes the patient's document |
| 2026-12-19 | Results are files, not values; no lab bookings or opening hours | Building stops on 22 December; the patient and the doctor already read files |
| 2026-12-19 | Health expenses are the patient's own notebook; an expense for a child stays in the list of the parent who paid (Youssef) | It is the parent who paid and asks for the money back. No link to the CNAM: it needs a real partner |
| 2026-12-20 | "Me prévenir quand il revient": any pharmacy of CareLink, one notice, then the alert ends (agreed in #60; Oumayma builds it) | Six demo pharmacies make "anywhere" enough; one notice avoids repeated messages; a medicine can reveal an illness, so only the patient sees the alert |
| 2026-12-20 | A public "Urgence" page with 190, 198 and 197 and the warning signs, without diagnosis or hospital list (Oumayma's #62, agreed by Youssef) | In an emergency people search for the number; we have no real hospital list, and CareLink must never diagnose |
| 2026-12-20 | The secretary's calendar for several doctors is one read-only week page, with no migration; actions stay on the front desk (Oumayma) | Brief 5.3: a multi-doctor calendar without clinical notes. One place for actions keeps the rules (who can confirm, check in, move) in one service |
| 2026-12-20 | The secretary sees "Congé" without the doctor's reason | The reason may be personal; the front desk only needs to know the doctor is away |
| 2026-12-23 | The deadline moves to 31 December; clinics (row 13) are built, Arabic (row 16) stays a future feature (Youssef) | A week more: clinics fit the pattern of the laboratories, while Arabic changes every page |
| 2026-12-23 | A clinic sees totals only, never an appointment or a patient (Youssef) | Access is given by the person it concerns: doctors already choose their own secretaries |
| 2026-12-23 | A doctor belongs to a clinic only after accepting, to one at a time, and leaves freely | Working hours have no place attached: with two clinics a patient wouldn't know where to go. The database enforces it |
| 2026-12-23 | Totals count only appointments after the doctor joined, and the invitation says that a doctor alone in a department shows their own totals | The doctor must know what they accept |
