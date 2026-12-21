# CareLink: final report

> **This is an outline (2026-12-19), not the report yet.** Each section says who writes it, what to say and where the content already is. Replace the points with text, then delete the *Writer* and *Sources* lines, this note and "Before we hand it in".
> Proposed dates: first text by the evening of 22 December, each person reads the other's sections on the 23rd, final version on the 24th.

| Section | Writer (proposed) | Content so far |
|---|---|---|
| 1. Summary | Both, last | To write |
| 2. The idea | Youssef | To write (doc 01 is empty) |
| 3. Who it helps | Youssef | To write |
| 4. Existing solutions | Youssef | Table proposed by Oumayma in PR #29, to check (doc 02 is empty) |
| 5. What CareLink does | Each their features | Oumayma's part written, with three pictures (21 December); Youssef's marked *To write* |
| 6. How it is used | Both | Screens in doc 11; use cases to write (doc 05 is empty) |
| 7. Architecture | Oumayma | First text, 21 December |
| 8. Design patterns | Oumayma | First text, 21 December |
| 9. Database | Oumayma | First text and diagrams, 21 December |
| 10. Security and privacy | Youssef | Ready in doc 10; the other quality goals to write (doc 04 is empty) |
| 11. Interface and accessibility | Oumayma | First text and picture, 21 December |
| 12. Tests | Youssef | Doc 12, to complete |
| 13. How we worked | Both | `CLAUDE.md`, doc 13, the pull requests |
| 14. Limits and future | Both | First text by Oumayma, 21 December |
| 15. Conclusion | Both, last | To write |
| Appendix A. Demo | Both | Scenario below, to rehearse |

## 1. Summary

*Writer: both, once the rest is written. Half a page.*

- What CareLink is, in two sentences; the problem; what works today; what makes it different; what we learned.

## 2. The idea

*Writer: Youssef. Sources: master brief, sections 1 to 3.*

- The problem: booking by phone, waiting without knowing how long, papers that get lost, medicines that are hard to find.
- The answer: one place for the whole path. Find a doctor, book, wait, keep the documents, follow the treatment, find the medicine.
- Why Tunisia first: cities and governorates, French, on-duty pharmacies.
- Every figure about the problem needs a source that one of us has opened. Without a source, present it as our observation.

## 3. Who it helps

*Writer: Youssef. Sources: master brief, section 4; doc 03.*

| Who | What CareLink changes for them |
|---|---|
| Patient | Finds a verified doctor and a free time, knows their place in the queue, keeps their record, documents and treatments together |
| Family | A parent manages a child's profile; an adult opens chosen areas to someone they trust, and can take it back |
| Doctor | Requests, calendar, days off, private notes and follow-ups in one place |
| Secretary | Check-in and waiting list for the doctors they work with |
| Pharmacist | Publishes stock, hours and duties |
| Administrator | Verifies doctors, manages accounts, with every change recorded |

## 4. Existing solutions

*Writer: Youssef. Sources: PR #29 (`docs/tunisia-comparison`), master brief, section 3.*

- A table: Med.tn, DabaDoc, TabibNet, Tobba.tn, ApothiCare, and CareLink, by feature.
- What we believe is different: medicines, pharmacies, treatments, documents and appointments together.
- **To check before writing it:** open each site, note the date, and say "we did not find" instead of "nobody does". A feature we did not see may still exist.

## 5. What CareLink does

*Writer: each person their own features. Source: doc 03, where each rule has a number (shown here in brackets). Oumayma's features are written (21 December); Youssef adds his under "Youssef" in each group.*

**Before anything else:** every person, doctor, pharmacy, laboratory, medicine stock and price in CareLink is invented. CareLink never diagnoses, prescribes or changes a dose: a dose is always the patient's own text, copied from their prescription, and every page about medicines says to ask the pharmacist.

### Finding and booking

**Oumayma.** A doctor writes their profile (licence number, specialty, city, address, presentation) and is hidden from patients until the administrator verifies it (DP-1, DP-2). They set their usual week, with working periods and the length of an appointment, and patients see the free times, always in Tunis time (AV-1, AV-6). The day before an appointment and again on the day, the patient gets a reminder; the first one asks them to cancel if they can't come. When a confirmed time comes free more than an hour ahead, the doctor's patients booked later get a notice and can move their appointment closer, without being told who cancelled (RM-1 to RM-3).

**Youssef.** *To write: the search with its filters and the next free time, booking, moving and cancelling an appointment, "Mes rendez-vous".*

### At the clinic

**Oumayma.** An appointment follows one set of steps, a state machine: pending, confirmed, arrived, in consultation, completed, or cancelled, absent or moved (AL-1). The doctor or their secretary confirms a request and checks the patient in, but only the doctor starts and ends the consultation (AL-2). Confirming one request for a time closes the others, and those patients are told (DD-6).

The doctor's dashboard shows the requests to answer, the appointments of the day with only the steps possible now, and the waiting room (DD-1 to DD-5). A doctor adds their secretaries, and a secretary can work for several doctors (SE-1, SE-2): the front desk shows the day and the waiting list in order of arrival (SE-4), and "Calendrier du cabinet" shows the week of all their doctors on one page, with only the patient's name, the time and the status (SE-7, SE-8).

Once they have arrived, the patient sees their place in the queue and an **estimated** wait, always called an estimate and explained: the real length of today's consultations once there are two (WR-1, WR-2). The other patients are counted, never named. They are told when they are next, and when it's their turn (WR-3, WR-4).

The doctor also has a week calendar, days off that patients can no longer book, private notes on a consultation that nobody else reads, and a list of follow-ups (CA-1 to CA-4).

![Sami in the waiting room: his place, the patients ahead, and how the estimate is calculated](images/report-waiting-room.png)

**Youssef.** *To write, if any of his features belong here.*

### Health information

**Oumayma.** A patient keeps their documents (PDF or photo, 5 MB at most) with a name, a category and a date, and shares one with a doctor they have seen; the doctor loses access as soon as it is withdrawn, and every opening by a doctor is recorded (DO-1 to DO-4). On request, an AI copies the text of a document; it stays marked "Lu par l’IA : à vérifier" until the patient checks it (DO-5).

Laboratories have their own accounts, created by the administrator. A patient allows a laboratory, which can then send them a result: it lands in their documents, marked "Envoyé par …", and the laboratory can't open it again (LB-1 to LB-5).

**Youssef.** *To write: the medical record shared by the patient, the family (children and relatives), health expenses.*

### Medicines

This is what makes CareLink different: the path doesn't stop at the appointment.

**Oumayma.** Anyone can search a medicine by brand or molecule, see its stock, and find the other brands with exactly the same molecule, dosage and form, those in stock first, always with "ask your pharmacist before changing" (ME-1 to ME-4). "Où le trouver" lists the pharmacies that say they have it (PH-4).

Pharmacies can be searched by city, "open now" and "on duty" (*de garde*), with their hours and their duties for the next two weeks (PH-1 to PH-3). A pharmacist manages only their own pharmacy: stock, hours and duties (PH-5). When no pharmacy has a medicine, a patient can press "Me prévenir quand il revient", and gets one notice as soon as a pharmacy has it again, even if two pharmacies save it at the same moment (SA-1 to SA-4).

A patient copies their treatments from the prescription; CareLink reminds them of each dose, lets them mark it taken or missed, and warns when 5 days or fewer are left, with the stock of the medicine and whether another brand is in stock (TR-1 to TR-8). A photo of a prescription can be read by an AI, which copies the names and dosages; the patient always checks the list against the paper, and nothing is saved (PS-1 to PS-5).

![A treatment almost finished, out of stock, with another brand in stock](images/report-treatments.png)

![A medicine with its other brands and the pharmacies that have it](images/report-medicine.png)

### Platform

**Oumayma.** A public "Urgence" page, linked from every page, calls 190 (SAMU), 198 (Protection civile) and 197 (Police) in one touch, lists the warning signs, and says that CareLink doesn't replace the emergency services (EM-1 to EM-4).

**Youssef.** *To write: accounts (sign-up, login, forgotten password, photo, deleting an account), verification of doctors, administration and its statistics.*

## 6. How it is used

*Writer: both. Sources: docs 03 and 11. This text also fills doc 05.*

Three stories, each with its steps and screenshots:

1. **A patient sees a doctor:** search, request, confirmation, check-in, waiting room, consultation, summary in the record.
2. **A parent helps a child:** child profile, booking for the child, notification to the parent.
3. **A patient finds a medicine:** treatment almost finished, notice, other brand, pharmacy that has it.

## 7. Architecture

*Writer: Oumayma. Source: doc 07. Figures counted on 21 December; count again on the 23rd.*

CareLink has three parts: a web app, an API and a database.

```mermaid
flowchart LR
    user([Patient, doctor, secretary,<br/>pharmacist, lab, admin]) --> browser[Browser]
    browser -->|pages| web["Web app<br/>Next.js"]
    browser -->|"JSON + login cookie"| api["API<br/>NestJS"]
    api -->|Prisma| db[("PostgreSQL<br/>on Neon")]
    api -.->|"only when the user asks"| ai([AI service])
```

| Part | Technology | Job |
|---|---|---|
| Web app (`apps/web`) | Next.js 16, React 19, Tailwind 4 | Shows the pages, in French, on a phone and a computer |
| API (`apps/api`) | NestJS 12, TypeScript | Login, permissions and every rule |
| Database | PostgreSQL 18 on Neon, through Prisma 7 | Keeps the data and refuses impossible data |

**The web app never talks to the database.** Everything goes through the API, so a rule can't be skipped by changing a page, and a mobile app could use the same API later. The only outside service is the AI that reads a prescription photo or a document, and it is called only when the user presses the button.

**One application split into modules, not microservices.** We were two people with nine days. Separate services would have meant several programs to run, connect and test, for no gain at our size. One big block of code would have meant constant conflicts between us. So the API is a *modular monolith*: one program, with one folder and one module per subject (appointments, pharmacies, treatments, family…). Each of us worked in our own modules, and a module shares only what it lists in `exports`. On 21 December the API has 23 modules.

**The path of one request.** A doctor presses "Confirmer" on an appointment:

1. The page sends `PATCH /appointments/:id/status` with the login cookie.
2. **Guards** find the user of the cookie (401 without one) and check the role (403 for a wrong role).
3. The **controller** checks the shape of the request with Zod (400 if it is wrong).
4. The **service** reads the appointment: someone else's gives 404, and a step the state machine doesn't allow gives 409.
5. It saves the new status, and closes the other requests for that time, in one transaction.
6. The **database** refuses it if it overlaps an accepted appointment (409).
7. An **event** is sent, and the notification module tells the patient.

**A rule is checked in three places**, each for its own reason: the page for a quick, clear message; the API, which is the real protection; the database, which still holds when two requests arrive at the same moment or when the API has a bug.

**Size on 21 December:** 35 tables, 16 migrations, 120 API routes, 43 pages.

**Limits we accept:** one API process (events and the login limit are kept in its memory), one shared database for development and the demo, and no deployment: CareLink runs on our computers.

## 8. Design patterns

*Writer: Oumayma. Source: doc 08.*

| Pattern | Problem it solves in CareLink |
|---|---|
| State machine | An appointment only takes allowed steps |
| Observer | Notifications without making the appointment code grow |
| Modular monolith | Two people working on one API without conflicts |
| Dependency injection | Tests can give the code another database |
| Guard | Login and role checked before any route runs |
| Data mapper | No SQL in the features, no private field in an answer |
| DTO and validation | No invalid data reaches the rules |

### State machine: the status of an appointment

**Problem.** An appointment has eight statuses: pending, confirmed, checked in, in progress, completed, cancelled, absent and rescheduled. With `if` checks spread over the code, it is easy to allow a wrong step, such as completing a cancelled appointment, or checking in a patient a week early.

**Pattern.** One table in `apps/api/src/appointments/transitions.ts` lists every allowed step, who may take it and when. Anything not in the table is refused.

```mermaid
stateDiagram-v2
    [*] --> pending: patient books
    pending --> confirmed: clinic, before the start
    pending --> cancelled: patient or clinic
    confirmed --> checked_in: clinic, same day
    confirmed --> cancelled: before the start
    confirmed --> no_show: clinic, after the start
    confirmed --> rescheduled: moved
    checked_in --> in_progress: doctor
    in_progress --> completed: doctor
```

```ts
// Part of the table. "staff" is the doctor or their secretary.
const transitions: Transition[] = [
  { from: 'pending', to: 'confirmed', by: staff, when: beforeStart },
  { from: 'confirmed', to: 'checked_in', by: staff, when: sameDay },
  { from: 'checked_in', to: 'in_progress', by: ['doctor'] },
  { from: 'in_progress', to: 'completed', by: ['doctor'] },
];
```

**What it gave us.** The rules are in one file, tested without a database. The **same table** tells the pages which buttons to show (`nextStatuses`), so a page can't offer a step the API would refuse. And when two people change one appointment at the same moment, the update asks for the old status too (`WHERE status = 'pending'`): the second finds no row and gets 409.

### Observer: notifications

**Problem.** When an appointment changes, someone must be told: the patient, the secretary, the next patient in the queue, the patients who could take a freed time. If the appointment code did all that itself, it would grow with each new feature.

**Pattern.** The appointment service announces `appointment.status_changed` and doesn't know who listens. The notifications, the waiting room and the reminders each listen on their own (`@nestjs/event-emitter`).

**What it gave us.** The waiting room and the "a time came free" notices were added later without touching the appointment code. If a notice fails, the appointment keeps its new status. *Limit:* events stay inside the running API, so a notice can be lost if it stops at that moment.

### The others, in short

- **Modular monolith:** see section 7.
- **Dependency injection:** a service asks for `PrismaService` in its constructor and NestJS provides it. Our e2e tests give it a transaction that is always rolled back, so they run on a real PostgreSQL database and leave nothing behind.
- **Guard:** a route only says who it is for (`@Roles('doctor')`); guards check it before the code runs. One guard also lets a family member act for a patient (`X-Patient-Id`), so no service needs its own family rule. A guard knows the role, not the owner: "is this appointment mine?" is checked in each service, which answers 404.
- **Data mapper (Prisma):** tables become typed objects, and each service picks the fields it returns. A doctor's licence number can't reach the public page, because it is never read for it. We didn't add repository classes, which would only repeat Prisma.
- **DTO and validation:** every route declares the exact shape it accepts with Zod; an extra field such as `verificationStatus: "verified"` gets a 400 before the service runs.

## 9. Database

*Writer: Oumayma. Source: doc 06.*

The database is PostgreSQL 18 on Neon, used through Prisma 7. On 21 December it has 35 tables and 16 migrations. Every change of the schema is a migration, reviewed in a pull request, and only one person changes the schema at a time, because we share one database.

**The diagram, by topic.** 35 tables don't fit on one page, so the diagram is split into five parts:

| Topic | Main tables |
|---|---|
| Accounts | `users`, `user_roles`, `patient_profiles`, `doctor_profiles`, `family_links`, `photos` |
| Appointments | `availabilities`, `appointments`, `doctor_time_off`, `consultation_notes`, `notifications` |
| Health information | `medical_entries`, `record_shares`, `documents`, `document_shares`, `expenses` |
| Medicines | `medicines`, `treatments`, `treatment_intakes`, `stock_alerts` |
| Places | `pharmacies`, `pharmacy_hours`, `pharmacy_duties`, `pharmacy_stock`, `labs`, `lab_services` |

Each diagram shows the tables of one topic and the links between them. A table of another topic (such as `users` or `patient_profiles`) appears again where a link needs it. Columns are in doc 06.

**1. Accounts**

```mermaid
erDiagram
    users ||--o{ user_roles : has
    users ||--o| patient_profiles : "may be"
    users ||--o| doctor_profiles : "may be"
    users |o--o| photos : shows
    users ||--o{ password_resets : asks
    users |o--o{ audit_logs : performs
    users ||--o{ doctor_secretaries : "works as secretary"
    doctor_profiles ||--o{ doctor_secretaries : "is helped by"
    users ||--o{ family_links : "helps through"
    patient_profiles ||--o{ family_links : "is helped through"
    cities |o--o{ patient_profiles : "lives in"
    cities ||--o{ doctor_profiles : "works in"
    specialties ||--o{ doctor_profiles : practises
```

**2. Appointments**

```mermaid
erDiagram
    doctor_profiles ||--o{ availabilities : "works during"
    doctor_profiles ||--o{ doctor_time_off : "is away during"
    doctor_profiles ||--o{ appointments : gives
    patient_profiles ||--o{ appointments : books
    appointments |o--o| appointments : "rescheduled from"
    appointments ||--o| consultation_notes : "has a private note"
    doctor_profiles ||--o{ consultation_notes : writes
    users ||--o{ notifications : receives
    appointments |o--o{ notifications : "is about"
```

**3. Health information**

```mermaid
erDiagram
    patient_profiles ||--o{ medical_entries : "has in their record"
    users |o--o{ medical_entries : writes
    appointments |o--o{ medical_entries : "summarised in"
    medical_entries |o--o| medical_entries : corrects
    patient_profiles ||--o{ record_shares : shares
    doctor_profiles ||--o{ record_shares : "is shown"
    patient_profiles ||--o{ documents : owns
    documents ||--|| document_contents : "bytes in"
    documents ||--o{ document_shares : "is shared by"
    doctor_profiles ||--o{ document_shares : "is shown"
    patient_profiles ||--o{ expenses : pays
    patient_profiles |o--o{ expenses : "is the child of"
    documents |o--o{ expenses : "is the invoice of"
```

**4. Medicines**

```mermaid
erDiagram
    patient_profiles ||--o{ treatments : takes
    medicines |o--o{ treatments : "is linked to"
    treatments ||--o{ treatment_intakes : "has doses marked"
    patient_profiles ||--o{ stock_alerts : "waits for"
    medicines ||--o{ stock_alerts : "is awaited in"
    medicines |o--o{ notifications : "is back in"
    medicines ||--o{ pharmacy_stock : "is stocked as"
```

**5. Pharmacies and laboratories**

```mermaid
erDiagram
    cities ||--o{ pharmacies : "is in"
    pharmacies ||--o{ pharmacy_hours : "opens during"
    pharmacies ||--o{ pharmacy_duties : "is on duty during"
    pharmacies ||--o{ pharmacy_stock : has
    pharmacies ||--o{ pharmacy_staff : employs
    users ||--o{ pharmacy_staff : "works as pharmacist"
    cities ||--o{ labs : "is in"
    labs ||--o{ lab_services : offers
    labs ||--o{ lab_staff : employs
    users ||--o{ lab_staff : "works at a lab"
    labs ||--o{ lab_patient_links : "is allowed by"
    patient_profiles ||--o{ lab_patient_links : allows
    labs |o--o{ documents : "sends results as"
```

**Choices worth explaining**

- **Login is separate from profiles.** `users` holds the account; being a patient or a doctor adds a profile. One person can have several roles, and a child is a user without email or password.
- **Appointments point to profiles,** so the database itself refuses an appointment whose "doctor" isn't a doctor.
- **Free times are not stored.** They are calculated from the weekly schedule, the days off and the booked appointments.
- **The medical record is never overwritten.** A correction adds a row that points to the old one, and a mistake is marked, not deleted. Each entry says who wrote it, the patient or a doctor.
- **Deleting an account keeps the row** with the name "Compte supprimé" and no email, phone or password, because the appointments of the doctors point to it.
- **Money is kept in whole millimes,** so totals are exact.

**Two people can't get the same time.** This is the most important rule, and the database keeps it, not only the API. A PostgreSQL *exclusion constraint* (`appointments_no_doctor_overlap`) refuses two accepted appointments of one doctor whose times overlap, even partly (09:00–09:30 against 09:15–09:45, which a unique index on the start time would miss). Requests that are still waiting may overlap: several patients can ask for the same time, and the doctor confirms one.

Checking first and writing after is not enough, because two requests can both pass the check. So the API writes, and turns the database's refusal into a 409. The tests prove it on a real database: two confirmations for one time at the same moment give one success and one 409 (`same-moment.e2e-spec.ts`), and so do two bookings sent together by one patient (`booking.e2e-spec.ts`).

**Other rules kept by the database**

| Rule | How |
|---|---|
| A pharmacy's duties don't overlap, and neither do a doctor's days off | Exclusion constraints |
| One current consultation summary per appointment | Partial unique index |
| One open share of a record per patient and doctor | Partial unique index |
| An email is stored in lower case | Check |
| A refund is never more than the expense | Check |
| A waiting medicine sends one notice, even when two pharmacies save it at once | `DELETE … RETURNING` in the transaction that saves the stock |

Dates are stored in UTC and always shown in Tunis time. All the data is invented.

## 10. Security and privacy

*Writer: Youssef. Source: doc 10. The other quality goals fill doc 04.*

- Passwords, sessions, limits on tries, forgotten password.
- Role **and** ownership are checked on every private route.
- A doctor reads a record only after the patient shares it, and each reading is recorded.
- Family access: an adult chooses the areas and the family member accepts; it can be withdrawn at any time. A child has no account, so the parent confirms being the guardian. The history says who really acted.
- What leaves CareLink: the photo of a prescription or the document to read goes to an AI service, only when the user asks, and the pages say so.
- Don't write that CareLink complies with the law or is approved: nobody checked that.

## 11. Interface and accessibility

*Writer: Oumayma. Source: doc 11.*

**One language and one look.** Every page is in French and shares one look kept in one file (`apps/web/src/lib/doctor-theme.ts`): calm green, two fonts, the same cards, buttons and fields. A warm colour is used only for what needs someone now (their turn, a dose to take, an emergency number), and always comes with a text or an icon, never a colour alone. There is no dark mode, by choice.

**Phone first.** A patient often uses CareLink from a phone, in a waiting room. The header is one row at every width; on phones it is a bell with the unread count and one "Menu" button. No page scrolls sideways from 320 px wide.

**Every state is shown.** Each page has its loading, empty, success and error states, and says what to do when the service doesn't answer ("Réessayer"). An estimated wait is always called an estimate, and text read by AI is marked "à vérifier" until the user checks it.

**Accessibility**

| Rule | How |
|---|---|
| Keyboard | Everything works without a mouse; the first Tab shows "Aller au contenu", which jumps over the menus |
| The focus is never lost | After an action the keyboard goes to the message, the new row or a sensible title (drawn first with `flushSync`) |
| Messages are read out | Changes and errors are in `role="status"` or `role="alert"` areas |
| Contrast | Text at least 4.5:1, borders of fields and buttons at least 3:1 |
| Repeated buttons | "Retirer" or "Ne plus me prévenir" carry the name of the medicine or the time for screen readers |
| Less motion | The one animation (a tick) stops for people who ask for less motion |

**How it was checked.** With axe-core, the keyboard and a headless browser, at 1280, 390 and 320 px, each page when it was built (doc 11 lists the dates). **It was not checked with a real screen reader**, and not by people with disabilities.

**Before and after.** Dr Amira's dashboard on the same day, with the same demo data: on the left, the version of 17 December, before the new look of the doctor pages (#10); on the right, the version of 21 December, after the new design (#51 to #59). The current patient comes first, the waiting room and the requests are beside the day, and every page shares the menu, the colours and the footer with the emergency number.

| Before (17 December) | After (21 December) |
|---|---|
| ![The doctor's dashboard on 17 December](images/report-dashboard-before.png) | ![The doctor's dashboard on 21 December](images/report-dashboard-after.png) |

*Both screenshots use only invented demo accounts, at 1280 px wide. "Confirmer" is missing on both because the requested time, 10:00, had already passed.*

## 12. Tests

*Writer: Youssef. Source: doc 12.*

- Unit tests for the rules, e2e tests of the API on a real PostgreSQL database, checks in the browser.
- On 19 December: 160 unit tests and 319 e2e tests. *Count again on the 23rd.*
- Two stories: the two bookings sent at the same moment, and the search that failed when a doctor was deleted meanwhile.

## 13. How we worked

*Writer: both. Sources: `CLAUDE.md`, doc 13, the pull requests.*

- Who built what (the plan tables in `CLAUDE.md`).
- One branch per feature, one pull request, reviewed by the other person. Show one review that found a real bug.
- **Exception to mention if asked:** PR #4 was merged by its author, without a review.
- Five important decisions and why (doc 13).
- **How we used AI:** we each worked with Claude, which wrote code, tests and documentation; we chose, tried and reviewed. The commits say so. *Check what the professor asks to declare.*

## 14. Limits and future

*Writer: both (first text by Oumayma, 21 December). Sources: "Future features" in `CLAUDE.md`, the "Not built" part of each spec in `documentation/specs`, "Limits we accept" in doc 07, docs 10 and 13. Update it on the 23rd: what gets merged by then leaves this section.*

### What CareLink is not

CareLink is a university project. **Every person, doctor, pharmacy, laboratory, stock and price in it is invented.** It doesn't diagnose, prescribe or change a dose, and it doesn't replace a doctor or the emergency services (the "Urgence" page sends people to 190, 198 and 197). It isn't deployed: it runs on our computers, with one shared test database.

### Limits of what is built

| Area | Limit | Why we accept it now |
|---|---|---|
| Data | All data is invented; real medicines, prices and pharmacies wait until after the project (decided on 19 December) | Real health data needs permissions and checks we can't do in nine days |
| Emails | No email is really sent: password links appear on a test page (`/dev/outbox`) | A real sending service needs an account and a domain |
| AI | The prescription scan and the document reading were only tested with a stand-in. The real test is ready, but the Anthropic account had no credit on 21 December. Without the AI, both answer "n’est pas disponible" in French, as they should | *Update this if the real test is done by the 23rd* |
| Running | One API process: events and the login limits live in its memory | Several copies would need a shared store (Redis, for example) |
| Sessions | Logging out clears the cookie, but a copied token stays valid until it expires (24 hours). No email verification | Refresh tokens with revocation are the next step |
| Family | Inviting a relative by email shows whether a patient account exists. Being a child's legal guardian is declared, not checked against a document. The guardian keeps access after the child turns 18. One guardian per child | Checking a guardian needs official documents; handing a profile over at 18 needs its own design |
| Family | A family member can't open the documents, the stock alerts or the expenses of someone they help | These areas came after the family feature |
| Accessibility | Checked with axe, the keyboard and three screen widths, but never with a real screen reader or by people with disabilities | Time |
| Search | Free times are calculated, not stored | Fine for hundreds of doctors; with many more, the next free time should be stored |
| Secretary's calendar | Hidden doctors are shown again after a reload | Small, noted in the review of #66 |

### CareLink and the CNAM

"Mes dépenses" is **the patient's own notebook**: they write down what they paid and follow their claim by hand (« À envoyer », « Envoyé », « Remboursé », « Refusé »). The CNAM never sees it, and nothing is sent to it.

So CareLink can't be used to cheat the CNAM: a wrong amount only misleads the patient. The real claim stays outside CareLink, on the official paper form (*bulletin de soins*), which the doctor fills in, stamps and signs, and which the pharmacist completes, with the price stickers of the medicines, the prescription and the invoices. The CNAM checks it against what it knows: the registered doctors and pharmacies, the official prices, and whether the patient is insured. *To check against an official CNAM source before the report is handed in, and to cite it.*

What CareLink adds is a reminder: an expense « À envoyer » shows the last day to send it, 60 days after the care (PR #70, Khalil). The CNAM's own page says that insured people « disposent d'un délai de 60 jours pour déposer leurs bulletins de soins », counted from the last date of care (https://www.cnam.nat.tn/espace_assure.jsp, read on 21 December 2026). What it doesn't do: no notice before the deadline (it would need a new notification type), no amount the CNAM should pay back, and no online claim.

**An online link to the CNAM** (sending the claim, following the refund) is a future feature. It would need the CNAM as a real partner, professionals identified with electronic signatures so that a claim can be trusted without paper, and the law and security work that comes with health and payment data. Until then, the patient can follow a refund on the CNAM's own services.

### Planned but not built (group 2 of the plan)

| Feature | What | Why not |
|---|---|---|
| Clinics and hospitals (row 13) | Clinic accounts: profile, doctors, departments, staff | Time; the doctor, secretary, pharmacy and laboratory accounts came first |
| Arabic (row 16) | The whole app in Arabic, right to left | Every page would need a second text and a mirrored layout; French was finished first |

### Future features

From the master brief and our comparison with Tunisian health sites. They need outside services, real partners or careful medical-safety work; the brief itself puts most of them "after validation".

| Feature | What it would do | What it needs |
|---|---|---|
| Teleconsultation | Video consultations with the doctor | A video service, consent, and rules for remote medicine |
| Online payment | Pay the consultation when booking | A payment provider and a merchant account |
| CNAM link | Send a claim and follow the refund online | The CNAM as a partner (see above) |
| Health data exchange (FHIR) | Send a record to a hospital or another app | A standard format and partners who read it; our record maps easily to FHIR |
| Sign-up by phone | Sign up with an SMS code instead of an email | An SMS provider |
| WhatsApp alerts | Reminders and "your medicine is back" on WhatsApp, with no health detail in the message (rule WA-2, agreed) | A Meta business account, an approved message template, and real phone numbers, which our test database must not hold |
| Blood donation | Donors by blood group and governorate, calls from the transfusion centre when a group is missing | New tables and pages, more health data to protect, and the CNTS as a partner |
| Health assistant (AI) | Answers general health questions | Careful medical-safety work: it must never diagnose |
| Map of doctors and pharmacies | Find the nearest one on a map | A map service and real addresses |
| Public hospitals | Departments and appointments in public hospitals | Partners in the public health system |
| Vaccine calendar | The vaccines due for a child, with reminders | The official Tunisian calendar, checked by a doctor |
| Questions to a doctor | A patient asks a short question in writing | Rules on who answers, and on responsibility |
| Reserve a medicine | Ask a pharmacy to keep a medicine aside | Pharmacies that agree, and what happens if nobody comes |
| Biometric unlock | Open the app with a fingerprint or the face | The mobile app |
| Mobile app | A phone app on the same API (optional in the plan) | Time; the website already works on phones |

### Smaller next steps, by feature

- **Medicines and stock alerts:** choose a city or one pharmacy for the alert, alerts for a child or a relative, a notice by email or SMS.
- **Laboratories:** booking and opening hours, results as values (not only files), a family member allowing a lab for someone else.
- **Expenses:** the amount the CNAM should pay back, reading an invoice with AI, reminders, exports, family members helping.
- **Family:** documents for a family member, two parents for one child, a caregiver for a child, handing the profile over at 18.
- **Account:** changing the email address, deleting a professional account, handing a child's profile to someone else.
- **Administration:** renaming or deleting specialties and cities, abuse reports.

## 15. Conclusion

*Writer: both, last. Half a page.*

- What works, what we would do differently, what each of us learned.

## Appendix A. Demo

*About 10 minutes. One person presents, the other clicks; change halfway. Accounts: doc 06, "Demo accounts".*

| # | Who | Show | Point to make |
|---|---|---|---|
| 1 | Visitor | Search a doctor by specialty, language and next free time | Useful without an account |
| 2 | Ines | Book a time of Dr Amira on another day | The request waits for an answer |
| 3 | Secretary | Confirm it, then check Ines in for **today's** 09:30 appointment | The secretary manages the front desk |
| 4 | Ines | Waiting room: her place and the estimate | Other patients are counted, never named |
| 5 | Dr Amira | Start and complete Sami's consultation, write the summary | Only the doctor can do this |
| 6 | Dr Amira | Confirm one of the two requests for 10:00 | The other is closed and that patient is told |
| 7 | Sami | Record with the new summary, then "Ma famille" and Lina | The patient decides who sees what |
| 8 | Sami | Treatment out of stock, other brand, pharmacy | What makes CareLink different |
| 9 | Sami | *If it was tried with the real AI:* photo of a made-up prescription, check what was read, see the stock | The AI only reads; the patient checks |
| 10 | Admin | Verify Dr Rania, then find them in the search | Doctors are checked before patients see them |

**Prepare it:**

- On the morning of the demo, run `npm run db:seed`: the appointments are rebuilt around that day. **Tell each other first**, the database is shared.
- Rehearse as often as you like, then run `npm run db:seed` again: it removes every appointment between a demo patient and a demo doctor, with its summary. Use only the demo accounts. Another account with a confirmed appointment at a demo time (9:00 or 9:30 with Dr Amira, for example) would make the command fail, and one at 10:00 would block step 6.
- The demo data puts Sami in the waiting room only on a weekday. The 24th is a Thursday.
- **Step 6 only works before 10:00.** Later, the app rightly refuses to confirm a time that has passed. If the demo is after 10:00, prepare two requests for the same time on the next day, from Walid and Nour.
- Use two browsers (or a private window), so that two people stay logged in.
- Load every page once before starting: the database sleeps when nobody uses it, and the first answer is slow.
- Plan B without internet: a recorded video of the same steps, and the screenshots.

## Before we hand it in

- [ ] Docs 01, 02, 04 and 05 filled, or removed from the list if the report covers them
- [ ] Format, length, language and date asked by the professor
- [ ] Every figure counted again, every outside claim with its source and date
- [ ] Screenshots show only demo accounts
- [ ] Demo rehearsed twice, with the time measured
- [ ] Both have read the whole report
