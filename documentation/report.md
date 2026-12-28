# CareLink: final report

> **This is an outline (2026-12-19), not the report yet.** Each section says who writes it, what to say and where the content already is. Replace the points with text, then delete the *Writer* and *Sources* lines, this note and "Before we hand it in".
> Proposed dates: first text by the evening of 22 December, each person reads the other's sections on the 23rd, final version on the 24th.

| Section | Writer (proposed) | Content so far |
|---|---|---|
| 1. Summary | Both, last | First text by Youssef (21 Dec), to read by Oumayma |
| 2. The idea | Youssef | First text (21 Dec), to read by Oumayma |
| 3. Who it helps | Youssef | First text (21 Dec), to read by Oumayma |
| 4. Existing solutions | Youssef | First text (21 Dec), from the public pages read that day; ApothiCare not loaded |
| 5. What CareLink does | Each their features | Both parts written (21 Dec), with eight pictures |
| 6. How it is used | Both | First text by Youssef (21 Dec), story 3 to check by Oumayma; doc 05 filled |
| 7. Architecture | Oumayma | First text, 21 December |
| 8. Design patterns | Oumayma | First text, 21 December |
| 9. Database | Oumayma | First text and diagrams, 21 December |
| 10. Security and privacy | Youssef | First text (21 Dec), to read by Oumayma; the quality table can fill doc 04 |
| 11. Interface and accessibility | Oumayma | First text and picture, 21 December |
| 12. Tests | Youssef | First text (21 Dec), to read by Oumayma; numbers to count again on the 23rd |
| 13. How we worked | Both | First text by Youssef (21 Dec), to read by Oumayma; numbers to count again on the 23rd |
| 14. Limits and future | Both | First text by Oumayma, 21 December |
| 15. Conclusion | Both, last | Draft (21 Dec); "What we learned" written by each |
| Appendix A. Demo | Both | Scenario below, to rehearse |

## 1. Summary

CareLink is a web platform that follows a patient through the whole path of care in Tunisia: finding a verified doctor, booking a time, waiting at the clinic, keeping a medical record and documents, following a treatment, finding the medicine in a pharmacy, and tracking what the care cost. It also gives doctors, secretaries, pharmacists, laboratories, clinics and an administrator the tools for their part of that path.

The problem it answers is that these steps are separate today: booking by phone, waiting without knowing how long, papers that get lost, and medicines that are hard to find. Several Tunisian sites already help with finding a doctor and booking (section 4); what we did not see on them is the part after the consultation, which is where CareLink adds the most: medicine stock and alerts, treatment reminders, the place in the waiting room, and laboratory results sent to the patient.

Everything described in this report works today, with invented data: nine kinds of users, 48 pages, 39 database tables, and 164 unit and 382 API tests (23 December). Two rules hold everywhere: **the patient decides who sees their health information**, and **CareLink never diagnoses, prescribes or changes a dose**. It is a university project, not a product: it isn't deployed, and the real medicines, pharmacies and the link with the CNAM are future work (section 14).

## 2. The idea

### The problem

In Tunisia, seeing a doctor usually starts with a phone call. The patient calls the clinic, sometimes several times, to find a free time. On the day, they wait in a full waiting room without knowing how long it will take. Afterwards, the prescription, the analysis results and the invoices are pieces of paper that are easy to lose between two visits. Then the medicine may be missing: the patient goes from pharmacy to pharmacy to find one that has it, pays for it, and sends the papers to the CNAM to be reimbursed later.

These are our own observations and those of the people around us, not measurements. Each step already has its tools: doctor directories, booking sites, lists of on-duty pharmacies. But they are separate, so nobody keeps the whole picture except the patient, on paper.

### Our answer

CareLink puts the whole path of a patient in one place:

1. **Find** a verified doctor by specialty, city, language or next free time.
2. **Book** a time; the doctor or the secretary confirms it, and reminders follow.
3. **Arrive and wait:** the secretary checks the patient in, and the patient sees their place in the queue with an estimated wait.
4. **After the consultation:** the doctor's summary goes into the patient's medical record, next to their documents and analysis results.
5. **Treatment:** the patient follows their medicines, with intake and refill reminders.
6. **Find the medicine:** its stock, the other brands of the same molecule, and the pharmacies that have it, open or on duty; or a notice when it is back.
7. **Expenses:** what was paid and what the CNAM has reimbursed.

Two rules hold everywhere. **The patient decides who sees their health information:** a doctor reads a record only after the patient shares it, and the patient can take it back. **CareLink never diagnoses, prescribes or changes a dose:** it organises what the patient and the doctors write, and anything read by AI is marked as such and checked by the patient.

### Why Tunisia first

The product is built around how care works here: cities grouped by governorate, on-duty pharmacies, a French interface, amounts in dinars, CNAM reimbursements followed by hand, and an emergency page with the Tunisian numbers (190, 198, 197). Arabic is planned but not built.

CareLink is a university project, built between 15 and 24 December 2026. Every person, medicine, stock and pharmacy in it is invented.

## 3. Who it helps

| Who | What CareLink changes for them |
|---|---|
| **Visitor** (no account) | Searches doctors, clinics, medicines, pharmacies and laboratories, and finds the emergency numbers |
| **Patient** | Finds a verified doctor and a free time without calling; knows their place in the queue; keeps their record, documents, treatments and expenses in one place; finds where a medicine is in stock, or is told when it is back |
| **Family** | A parent manages a child's profile; an adult opens chosen areas (appointments, treatments, record) to someone they trust, who must accept, and can take it back at any time |
| **Doctor** | Answers requests, sees the week, sets days off, writes private notes and follow-ups, and reads a patient's record only when the patient shares it |
| **Secretary** | Confirms and moves appointments, checks patients in, runs the waiting list, and sees the week of every doctor they work for |
| **Pharmacist** | Publishes the stock, the opening hours and the on-duty days of their pharmacy |
| **Laboratory** | Publishes its analyses with price and delay, and sends a result straight into the documents of a patient who allowed it |
| **Clinic or hospital** | Has a public page with its departments and doctors, invites doctors, and sees totals of the week, never a patient |
| **Administrator** | Verifies doctors before patients see them, manages accounts, pharmacies, laboratories and clinics, and reads the statistics and the history of changes |

Each role sees only what it needs. A secretary sees names, times and statuses, never a record, a note or the reason of a day off. A laboratory sees only the name and date of birth of the patients who allowed it. A clinic sees only totals per department. The administrator manages the platform but cannot open anyone's medical record, and the history of changes never says which patient was concerned.

## 4. Existing solutions

Several Tunisian sites already help patients find a doctor. We read the public pages of four of them on **21 December 2026**, and compared what they advertise with CareLink. The table shows what we **saw on the pages we read**, not a test of each product: a feature we did not see may exist behind a login or on another page. The details, with the pages read and quotes, are in doc 02.

| Feature | Med.tn | DabaDoc | TabibNet | Tobba | **CareLink** |
|---|---|---|---|---|---|
| Doctor search by specialty and city | Yes | Yes | Yes | Yes | **Yes**, also by language and next free time |
| Online booking | Yes | Yes | Yes | Yes | **Yes** |
| Teleconsultation | Not seen | Yes | Unclear | No (the site says so) | No (future feature) |
| Home visits | Not seen | Yes | Not seen | Not seen | Shown as information; arranged with the clinic |
| Medical record and documents | Not seen | Not seen | Yes | Not seen | **Yes**, shared by the patient with chosen doctors |
| Family accounts | Not seen | Not seen | Yes | Not seen | **Yes**, children and chosen areas for adults |
| Medicine information | Names, laboratories, classes | Not seen | Not seen | Not seen | **Yes**: molecule and other brands (invented data) |
| Medicine stock in pharmacies | Not seen | Not seen | Not seen | Not seen | **Yes** (invented data), and a notice when it is back |
| Pharmacies and on-duty pharmacies | Yes | Not seen | Not seen | Not seen | **Yes** |
| Treatment reminders | Not seen (appointment reminders only) | Not seen (appointment reminders only) | Not seen (appointment reminders only) | Not seen | **Yes**, intake and refill |
| Place in the queue and estimated wait | Not seen | Not seen | Not seen | Not seen | **Yes** |
| Insurance (CNAM) | Not seen | Not seen | Refund estimates | Not seen | Manual tracking of refunds, no link to the CNAM |
| Laboratory results sent to the patient | Not seen | Not seen | Not seen | Not seen | **Yes** |
| Tools for doctors and secretaries | Not read | Reminders for patients | Yes, with secretary accounts | Separate site, not read | **Yes** |

We could not load the site of ApothiCare, the pharmacists' official on-duty service, on that day, so it is not in the table.

**What we take from it.** Finding a doctor and booking online are already well covered, and TabibNet in particular offers records, family accounts, insurance estimates and secretary accounts. We do not claim that CareLink is the first to do these. What we did not see on any of the pages we read is the part that follows the consultation: **finding a medicine in stock, following a treatment with reminders, knowing one's place in the waiting room, and receiving a laboratory result in the same place**. CareLink's aim is to join these steps to the appointment, in one path (section 2). On the other side, the other sites have real doctors and real data, and CareLink has only invented ones.

## 5. What CareLink does

*Writer: each person their own features. Source: doc 03, where each rule has a number (shown here in brackets). Both parts written on 21 December.*

**Before anything else:** every person, doctor, pharmacy, laboratory, medicine stock and price in CareLink is invented. CareLink never diagnoses, prescribes or changes a dose: a dose is always the patient's own text, copied from their prescription, and every page about medicines says to ask the pharmacist.

### Finding and booking

**Oumayma.** A doctor writes their profile (licence number, specialty, city, address, presentation) and is hidden from patients until the administrator verifies it (DP-1, DP-2). They set their usual week, with working periods and the length of an appointment, and patients see the free times, always in Tunis time (AV-1, AV-6). The day before an appointment and again on the day, the patient gets a reminder; the first one asks them to cancel if they can't come. When a confirmed time comes free more than an hour ahead, the doctor's patients booked later get a notice and can move their appointment closer, without being told who cancelled (RM-1 to RM-3).

**Youssef.** *Doctor search.* Anyone can search, without an account, by name, specialty and city, and filter by language, consultation type (at the clinic or at home) and free time (today, within 3 or 7 days). Only doctors verified by the administrator appear. Each result shows the doctor's next free time within 14 days, the same as on their booking page, and the list can be sorted by the earliest one. The filters are in the page address, so a search can be shared or bookmarked.

![Doctor search with filters and the next free time](images/doctor-search.png)

*Booking.* A patient chooses one of the free times on the doctor's page; a visitor is sent to the login page and back. The booking is a request: the doctor or their secretary confirms it. Several patients may ask for the same time, but only one can be confirmed, and the others are told the time went to someone else. A patient can't hold two appointments at the same time, even by sending two requests at the same moment (section 12).

*Moving and cancelling.* "Mes rendez-vous" lists the coming appointments, soonest first, and the history. A patient can cancel, or move an appointment to another free time of the same doctor. **A confirmed time is kept until the move is accepted:** the move is a new request, and the old time is given up only when the clinic confirms the new one, in the same transaction. The doctor or the secretary can also move an appointment at once, and the patient is told.

### At the clinic

**Oumayma.** An appointment follows one set of steps, a state machine: pending, confirmed, arrived, in consultation, completed, or cancelled, absent or moved (AL-1). The doctor or their secretary confirms a request and checks the patient in, but only the doctor starts and ends the consultation (AL-2). Confirming one request for a time closes the others, and those patients are told (DD-6).

The doctor's dashboard shows the requests to answer, the appointments of the day with only the steps possible now, and the waiting room (DD-1 to DD-5). A doctor adds their secretaries, and a secretary can work for several doctors (SE-1, SE-2): the front desk shows the day and the waiting list in order of arrival (SE-4), and "Calendrier du cabinet" shows the week of all their doctors on one page, with only the patient's name, the time and the status (SE-7, SE-8).

Once they have arrived, the patient sees their place in the queue and an **estimated** wait, always called an estimate and explained: the real length of today's consultations once there are two (WR-1, WR-2). The other patients are counted, never named. They are told when they are next, and when it's their turn (WR-3, WR-4).

The doctor also has a week calendar, days off that patients can no longer book, private notes on a consultation that nobody else reads, and a list of follow-ups (CA-1 to CA-4).

![Sami in the waiting room: his place, the patients ahead, and how the estimate is calculated](images/report-waiting-room.png)

### Health information

**Oumayma.** A patient keeps their documents (PDF or photo, 5 MB at most) with a name, a category and a date, and shares one with a doctor they have seen; the doctor loses access as soon as it is withdrawn, and every opening by a doctor is recorded (DO-1 to DO-4). On request, an AI copies the text of a document; it stays marked "Lu par l’IA : à vérifier" until the patient checks it (DO-5).

Laboratories have their own accounts, created by the administrator. A patient allows a laboratory, which can then send them a result: it lands in their documents, marked "Envoyé par …", and the laboratory can't open it again (LB-1 to LB-5).

**Youssef.** *Medical record.* A patient keeps their conditions, allergies and vaccinations on one timeline, grouped by year, and each entry says who wrote it: the patient, or the doctor by name. Nothing is overwritten: a correction keeps the old version. A doctor sees the record only after the patient shares it with them, and can then add entries and write a summary of each completed consultation, with a follow-up date, which the patient reads in their record. The patient can withdraw the share at any time, and every reading is recorded.

![Medical record: one timeline, with who wrote each entry](images/medical-record.png)

*Family.* A parent creates a profile for a child, who has no account, and does everything for them: book, follow treatments, keep the record. An adult can also open chosen areas (appointments, treatments, record) to a relative they trust, who must accept; the patient can change or end it at any time. On every patient page, "Pour qui ?" chooses the person, and the page always says whose information it shows. A child's notifications reach the parent.

![Ma famille: Sami manages Lina's profile and helps Ines with her appointments and treatments](images/family.png)

*Health expenses.* In "Mes dépenses", a patient notes what they paid for care: date, type, amount in dinars, who was paid, and the invoice from their documents. They follow the CNAM reimbursement by hand (to send, sent, reimbursed, refused) and see, for each year, what they paid, what came back and what is left. An expense can be for a child. Only the patient sees it, and the page says that CareLink sends nothing to the CNAM.

![Mes dépenses: each expense with its reimbursement status](images/expenses.png)

### Medicines

This is what makes CareLink different: the path doesn't stop at the appointment.

**Oumayma.** Anyone can search a medicine by brand or molecule, see its stock, and find the other brands with exactly the same molecule, dosage and form, those in stock first, always with "ask your pharmacist before changing" (ME-1 to ME-4). "Où le trouver" lists the pharmacies that say they have it (PH-4).

Pharmacies can be searched by city, "open now" and "on duty" (*de garde*), with their hours and their duties for the next two weeks (PH-1 to PH-3). A pharmacist manages only their own pharmacy: stock, hours and duties (PH-5). When no pharmacy has a medicine, a patient can press "Me prévenir quand il revient", and gets one notice as soon as a pharmacy has it again, even if two pharmacies save it at the same moment (SA-1 to SA-4).

A patient copies their treatments from the prescription; CareLink reminds them of each dose, lets them mark it taken or missed, and warns when 5 days or fewer are left, with the stock of the medicine and whether another brand is in stock (TR-1 to TR-8). A photo of a prescription can be read by an AI, which copies the names and dosages; the patient always checks the list against the paper, and nothing is saved (PS-1 to PS-5).

![A treatment almost finished, out of stock, with another brand in stock](images/report-treatments.png)

![A medicine with its other brands and the pharmacies that have it](images/report-medicine.png)

### Platform

**Oumayma.** A public "Urgence" page, linked from every page, calls 190 (SAMU), 198 (Protection civile) and 197 (Police) in one touch, lists the warning signs, and says that CareLink doesn't replace the emergency services (EM-1 to EM-4).

**Youssef.** *Account.* Sign-up and login by email, a forgotten-password link (shown on a test page, since no real email is sent), a profile photo, and the deletion of a patient account: the identity is erased, and what doctors wrote stays under "Compte supprimé".

*Clinics and hospitals.* Anyone finds a clinic by city and name, sees its departments and their doctors, and books with a doctor as usual. The clinic keeps its own page, and invites verified doctors. **The doctor decides:** they appear only after accepting, belong to one clinic at a time, and can leave whenever they want. Joining gives the clinic no access to appointments or patients: it sees only this week's totals per department, and the invitation says so before the doctor accepts (CL-1 to CL-8).

![A clinic's page: its departments and the doctors who accepted](images/report-clinic.png)

*Administration.* The administrator verifies each doctor, with their licence number, before patients can see them, and can withdraw it later. They find and suspend accounts, create the secretary, pharmacy, laboratory and clinic accounts, and add specialties and cities. A statistics page shows accounts by role and appointments by result and by day over 7, 30 or 90 days, and the history of sensitive actions, which never names the patient concerned. Every change made by the administrator is recorded.

![Statistiques: accounts by role and appointments by result, with no patient named](images/admin-insights.png)

## 6. How it is used

Three stories show how the features of section 5 work together. They use the demo accounts (doc 06), so anyone can follow them. Doc 05 lists the user stories of each role.

### Story 1: Ines sees a doctor

Ines wants to see a doctor this week.

1. **Search.** On the home page, without logging in, she searches for a doctor in her city. Each result shows the doctor's next free time, and she sorts by the earliest one.
2. **Request.** On Dr Amira's page she chooses Thursday at 9:30. She is asked to log in, comes back to the same page, and sends the request. It shows as « Demande à confirmer » in « Mes rendez-vous ».
3. **Confirmation.** At the clinic, the secretary sees the request on « Accueil du cabinet » and confirms it. Ines gets a notification. If another patient had asked for the same time, that request is closed and that patient is told.
4. **Reminders.** The day before and again on the morning, Ines is reminded of the appointment; the first reminder asks her to cancel if she can't come, so the time can go to someone else.
5. **Arrival.** On Thursday the secretary checks her in. On her phone, Ines sees her place in the queue, the number of patients ahead (never their names) and an estimated wait, always called an estimate.
6. **Her turn.** She is told when she is next, then when Dr Amira starts the consultation.
7. **After.** Ines has shared her medical record with Dr Amira. After the consultation, Dr Amira writes a short summary with a follow-up date. Ines reads it in « Mon dossier », marked as written by Dr Amira, next to what she wrote herself.

![The waiting room on a phone: third in line, about 40 minutes](images/phone-waiting-room.png)

### Story 2: Sami helps his daughter Lina

Sami's daughter Lina is 8. She has no account; Sami manages everything for her.

1. **Lina's profile.** In « Ma famille », Sami creates a profile for Lina and confirms that he is her legal guardian. Lina can't log in: she has no email and no password.
2. **Booking for Lina.** On a doctor's page, the booking box asks « Pour qui ? ». Sami chooses Lina, and the request is in Lina's name.
3. **Notifications.** When the clinic confirms, the notification reaches Sami, with Lina's name, since Lina has no account.
4. **Lina's pages.** On « Rendez-vous », « Traitements » or « Dossier médical », Sami switches « Pour qui ? » to Lina. Each page says clearly whose information it shows.
5. **The cost.** Sami notes the consultation in « Mes dépenses », marked « pour Lina », with the status « À envoyer », and follows the CNAM refund himself.
6. **Help for an adult.** Ines, a relative, asks Sami to help with her appointments and treatments, but not her record. She opens those two areas to him; Sami accepts. Ines can take them back at any time, and the history says that Sami acted, not Ines.

![Ma famille: Lina's profile, and Ines who lets Sami help](images/family.png)

### Story 3: Sami finds his medicine

Sami follows a treatment that his doctor prescribed.

1. **The treatment.** In « Traitements », Sami copies the treatment from his prescription: the medicine, his dose as written by the doctor, the times, the number of units. CareLink never chooses or changes a dose. It reminds him of each dose, and he marks it taken or missed.
2. **Almost finished.** When 5 days or fewer are left, CareLink warns him and sends one notification. The warning says that the medicine is out of stock, and that another brand with exactly the same molecule, dosage and form is in stock.
3. **The other brand.** On the medicine's page, Sami sees the other brands, those in stock first, with « Demandez à votre pharmacien avant de changer ».
4. **Where to find it.** « Où le trouver » lists the pharmacies that have it, and he can keep only those open now or on duty (*de garde*).
5. **When nobody has it.** For a medicine that no pharmacy has, Sami presses « Me prévenir quand il revient ». As soon as a pharmacy saves it in its stock, he gets one notification, with « Voir où le trouver ».

![A treatment almost finished, out of stock, with another brand in stock](images/report-treatments.png)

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

**One application split into modules, not microservices.** We were two people with nine days. Separate services would have meant several programs to run, connect and test, for no gain at our size. One big block of code would have meant constant conflicts between us. So the API is a *modular monolith*: one program, with one folder and one module per subject (appointments, pharmacies, treatments, family…). Each of us worked in our own modules, and a module shares only what it lists in `exports`. On 23 December the API has 24 modules.

**The path of one request.** A doctor presses "Confirmer" on an appointment:

1. The page sends `PATCH /appointments/:id/status` with the login cookie.
2. **Guards** find the user of the cookie (401 without one) and check the role (403 for a wrong role).
3. The **controller** checks the shape of the request with Zod (400 if it is wrong).
4. The **service** reads the appointment: someone else's gives 404, and a step the state machine doesn't allow gives 409.
5. It saves the new status, and closes the other requests for that time, in one transaction.
6. The **database** refuses it if it overlaps an accepted appointment (409).
7. An **event** is sent, and the notification module tells the patient.

**A rule is checked in three places**, each for its own reason: the page for a quick, clear message; the API, which is the real protection; the database, which still holds when two requests arrive at the same moment or when the API has a bug.

**Size on 23 December:** 39 tables, 17 migrations, 136 API routes, 48 pages.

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

The database is PostgreSQL 18 on Neon, used through Prisma 7. On 23 December it has 39 tables and 17 migrations. Every change of the schema is a migration, reviewed in a pull request, and only one person changes the schema at a time, because we share one database.

**The diagram, by topic.** 39 tables don't fit on one page, so the diagram is split into six parts:

| Topic | Main tables |
|---|---|
| Accounts | `users`, `user_roles`, `patient_profiles`, `doctor_profiles`, `family_links`, `photos` |
| Appointments | `availabilities`, `appointments`, `doctor_time_off`, `consultation_notes`, `notifications` |
| Health information | `medical_entries`, `record_shares`, `documents`, `document_shares`, `expenses` |
| Medicines | `medicines`, `treatments`, `treatment_intakes`, `stock_alerts` |
| Places | `pharmacies`, `pharmacy_hours`, `pharmacy_duties`, `pharmacy_stock`, `labs`, `lab_services` |
| Clinics | `clinics`, `clinic_staff`, `clinic_departments`, `clinic_doctors` |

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

**6. Clinics and hospitals**

```mermaid
erDiagram
    cities ||--o{ clinics : "is in"
    clinics ||--o{ clinic_staff : employs
    users ||--o{ clinic_staff : "works for a clinic"
    clinics ||--o{ clinic_departments : "is divided into"
    clinics ||--o{ clinic_doctors : invites
    doctor_profiles ||--o{ clinic_doctors : accepts
    clinic_departments |o--o{ clinic_doctors : groups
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

CareLink holds health information, so we treated security as part of every feature, not as a final step. The detailed rules, route by route, are in doc 10; this section gives the principles and how they are built.

### Accounts and sessions

- **Passwords** are hashed with argon2id, which is slow on purpose, so a stolen hash is expensive to crack. The hash never leaves the API.
- **Sessions** are a signed token, valid 24 hours, kept in an `httpOnly` cookie that JavaScript cannot read. The roles are read from the database on every request, not from the token, so suspending an account takes effect at once.
- **Limits on tries:** 5 logins, 10 sign-ups and 5 family invitations a minute from one address. A wrong email and a wrong password give the same answer in about the same time, so nobody can test which emails have an account.
- **Forgotten password:** the link works once, for 30 minutes; the database keeps only a fingerprint of it, and a new password closes every open session. Since CareLink sends no real emails, the messages appear on a test page that only the developer's own computer can open.
- **Nobody chooses a professional role at sign-up.** Doctors are verified by the administrator before patients can see them; secretary, pharmacist, laboratory and clinic accounts are created by the administrator, and each creation is recorded.

### Role and ownership on every private route

Every private route checks two things: **the role** (only a doctor can answer a request) and **the ownership** (only *this* doctor, for *their* appointment). The role is checked before the route runs; the ownership is checked in the service, when the data is read. Someone who has no right to a record gets the same "not found" answer as for a record that doesn't exist, so the answer reveals nothing. Every request body is validated, and unknown fields are refused.

### Health information belongs to the patient

- **Medical record:** being a doctor opens nothing. The patient shares their record with a doctor they have seen, and can withdraw it at any time. Every reading by a doctor and every change is written in an audit log, in the same transaction, so there is no access without its line. Entries are never overwritten: a correction adds a new line and keeps the old one.
- **Documents** follow the same rule, one document at a time.
- **What each role does not see:** a secretary sees names, times and statuses, never a record, a note or the reason of a doctor's day off. A laboratory sees only the name and date of birth of the patients who allowed it, and cannot open a result again once sent. A clinic sees only the week's totals per department. The administrator has no route to records, and the history they read never names the patient concerned, because a patient's name next to a doctor's already says who consults whom.
- **Sensitive by nature:** treatments, expenses and the medicines a patient waits for can reveal an illness, so only the patient sees them (and, for treatments, the family members they allow). Nothing records who searched for which medicine or pharmacy.

### Family access

An adult chooses each area they open to a family member (appointments, treatments, record); all are closed at first, the other person must accept, and either can end it at any time, with effect from the next request. While acting for someone, a helper has only the rights of a patient, even if they are a doctor or an administrator. A child's profile has no email and no password, so nobody can log in as a child; the parent confirms being the guardian. The audit log names who really acted.

### What leaves CareLink

Only one thing: when the patient asks for it, the photo of a prescription or a document is sent to an AI service (Claude, by Anthropic) to read its text. The page says so before sending. What the AI read is marked as such and stays "to check" until the patient confirms it; CareLink never diagnoses, prescribes or changes a dose. Everything else stays in our database, which holds only invented data. No secret is in the repository.

### What we do not claim

We did not check CareLink against Tunisian law on health data, and it is not approved by any authority. Known limits: a copied session token stays valid until it expires (no logout everywhere); emails are not verified; being a child's guardian is declared, not checked against a document; inviting a relative by email shows whether that email has a patient account.

### Other quality goals

| Goal | How CareLink meets it |
|---|---|
| **Reliability** | The database itself refuses two accepted appointments of one doctor at the same time, overlapping days off and duties; the rules that matter run in transactions and are tested with requests sent at the same moment |
| **Maintainability** | One TypeScript application split into modules, validation in one style (Zod), automatic lint and type checks, and a test for each important rule (section 12) |
| **Usability and accessibility** | One language (French) and one look on every page, phone and computer, keyboard use and announced messages, checked with axe at three widths (section 11) |
| **Performance** | Fast enough for a demo: most pages answer at once; a login takes about a quarter of a second, on purpose, because of the password hashing |
| **Honesty of the data** | Every estimate is called an estimate, every text read by AI is marked, and every person and stock is invented |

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
| Less motion | Smooth scrolling and the entrances of titles and pages stop for people who ask for less motion |

**How it was checked.** With axe-core, the keyboard and a headless browser, at 1280, 390 and 320 px, each page when it was built (doc 11 lists the dates). **It was not checked with a real screen reader**, and not by people with disabilities.

**Before and after.** Dr Amira's dashboard on the same day, with the same demo data: on the left, the version of 17 December, before the new look of the doctor pages (#10); on the right, the version of 21 December, after the new design (#51 to #59). The current patient comes first, the waiting room and the requests are beside the day, and every page shares the menu, the colours and the footer with the emergency number.

| Before (17 December) | After (21 December) |
|---|---|
| ![The doctor's dashboard on 17 December](images/report-dashboard-before.png) | ![The doctor's dashboard on 21 December](images/report-dashboard-after.png) |

*Both screenshots use only invented demo accounts, at 1280 px wide. "Confirmer" is missing on both because the requested time, 10:00, had already passed.*

## 12. Tests

We tested at three levels. Every pull request says which of them were run, and the reviewer checks it.

| Level | What it checks | How many (23 December) |
|---|---|---|
| **Unit tests** | The rules on their own, without a database: which status can follow which, free times, opening hours, waiting estimates, refills | 164 tests in 25 files |
| **API tests (end to end)** | Real HTTP requests to the API, on a real PostgreSQL database: who may call a route, what is refused, what the database keeps | 382 tests in 34 files |
| **Browser checks** | Each new page, by hand and in a headless browser, at three widths (1280, 390 and 320 pixels), with the keyboard and the axe accessibility checker | Each feature, before its pull request |

*Count again on the 23rd.*

**How the API tests use the database.** Almost every test runs inside a transaction that is cancelled at the end, so it leaves nothing behind and the tests can share one database. Since the cancelled transactions leave nothing behind, we first ran them on the shared Neon database; later, to work in parallel, on a database on our own computer or a temporary copy of the Neon database (a Neon branch). The tests that need two connections at the same moment commit their rows with a unique tag and delete them afterwards.

**What we test first.** The rules where a mistake would hurt someone: two patients must never get the same time; a doctor without the patient's permission must not read a record; a secretary must not see a doctor's notes; a family member must not do more than the patient allowed. For each, there is a test that tries what should be refused and checks that it is.

### Two stories

**Two bookings at the same moment.** A patient could send the same request twice, for example by clicking twice on a slow connection. Each request checked that the patient had no other appointment at that time, found none, and was saved: two requests for one time. We wrote a test that sends both at exactly the same moment on two real connections; without a fix, it got two successes in 4 runs out of 4. The fix locks the patient's row during the check, so the second request waits, sees the first, and is refused (409). On top of that, the database itself refuses two accepted appointments of one doctor that overlap, whatever the code does. Oumayma later found the same kind of race when two requests for one time are confirmed at the same moment, and fixed it with a lock too: confirming locks the doctor's row, so a second confirmation for the same time waits, sees the time is taken, and is refused (409). A test sends three confirmations at once, 20 times, and always gets one success and two refusals.

**The search that failed now and then.** The doctor search sometimes answered with an error, and only when the whole test suite ran at once. The cause: the database library reads a doctor's profile first, then the account in a separate query. When another test deleted a doctor between the two, the profile had no account any more, and the search answered with an error. The search now leaves such a doctor out, and a unit test checks it. The bug was real, not only in the tests: it could happen to a visitor the moment an account is deleted.

### What we did not test

No automatic tests of the web pages themselves (only the browser checks), no test with a real screen reader, and no load test with many users at once. The prescription scan and the document reading were tested with a stand-in for the AI service.

## 13. How we worked

### The team

CareLink was built by Youssef Jlassi and Oumayma Ben Taher from 15 to 31 December 2026. The first deadline was the 24th; when it was moved by a week, we added the clinics, then tested, finished the report and rehearsed. Mohamed Khalil Saddem joined on 19 December; he worked on testing and one small feature.

| Person | What they built |
|---|---|
| **Youssef** | Login and accounts, doctor search and its filters, booking, « Mes rendez-vous », moving appointments, medical record, family, health expenses, clinics and hospitals, administration and its statistics, the new look of the site (home pages, menus, the patient's home), the README |
| **Oumayma** | Database schema, doctor profiles, availability, the appointment state machine, the doctor's dashboard and calendar, the secretary's desk and calendar, medicines, the prescription scan, treatments, pharmacies, waiting room, reminders, documents, laboratories, stock alerts, the « Urgence » page, the architecture documents |
| **Khalil** | The CNAM deadline in « Mes dépenses » (#70), the manual test report (#73), and his name in the README (#38) |

On 21 December, `main` had 228 commits (127 by Youssef, 98 by Oumayma, 3 by Khalil) and 65 merged pull requests. *Count again on the 23rd.*

### How we organised the work

- **One branch per feature, one pull request, reviewed by another person.** Nobody merges their own work without a review: since 19 December GitHub refuses any change to `main` without a pull request and an approval, administrators included. All branches are kept, so the history of each feature stays visible.
- **One shared file, `CLAUDE.md`,** at the root of the repository: the plan with an owner and a status for each feature, "next tasks" for each person, requests between us, and a session log where each work session ends with what was done, where it stopped and what comes next. Each of us read it at the start of every session.
- **One shared database** on Neon, with strict rules: only one person changes the schema at a time, every change is a migration in a pull request, and nobody accepts a reset. Tests ran on temporary copies of the database.
- **A plan ordered by need** (decided on 17 December): what makes CareLink useful first, then the rest. What didn't fit is listed in section 14.
- Khalil had read access only, and worked from his own copy (fork) of the repository, with written step-by-step tasks.

### A review that found a real bug

When Oumayma built the laboratories (#39), a laboratory could send a result to a patient who had allowed it. In the review, Youssef noticed the order of two steps: the code checked the permission first, and locked the patient's row after. If the patient withdrew the permission, or deleted their account, at that very moment, the result could still be sent. Oumayma reversed the order, so the patient is locked before the check, and added a test that runs both actions at the same moment on two real database connections. The test fails with the old order and passes with the new one.

Reviews also caught smaller things: a build that failed on one page (#14), a migration error (#25), messages still in English, and focus lost for keyboard users. **One exception:** pull request #4, on the first day, was merged by its author without a review.

### Five decisions and why

| Decision | Why |
|---|---|
| **One application split into modules,** not microservices (15 December) | Two people, nine days: one program to run and test, but each of us in our own modules (section 7) |
| **The database refuses double bookings** (15 December) | The code alone can't stop two requests arriving at the same moment; a database constraint can (section 9) |
| **A booking is a request the clinic confirms** (17 December) | Doctors keep control of their day, and several patients may ask for one time |
| **The patient decides who sees their record** (18 December) | Health information belongs to the patient: being a doctor opens nothing (section 10) |
| **The final product, not only the minimum** (17 December) | The minimum was ready early; we built the rest of the brief in order of need instead of stopping |

More than 100 decisions, each with its reason, are in doc 13.

### How we used AI

We each worked with an AI assistant. Youssef and Oumayma used **Claude Code** (Anthropic), and Khalil used **GitHub Copilot**. The assistant wrote most of the code, the tests and the documentation, from our instructions. **We decided** what to build, the rules and the design; **we reviewed** every pull request, often asking for changes; and **we tested** each feature in the browser. Every pull request made with Claude Code says so in its description, and most commits name Claude as co-author.

We kept the same rule inside CareLink: the AI that reads a prescription or a document only copies text, which the patient checks, and it never diagnoses or advises.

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
- **Clinics:** several addresses, a doctor in several clinics with hours for each, several accounts for one clinic, and a clinic filter in the doctor search.
- **Expenses:** the amount the CNAM should pay back, reading an invoice with AI, reminders, exports, family members helping.
- **Family:** documents for a family member, two parents for one child, a caregiver for a child, handing the profile over at 18.
- **Account:** changing the email address, deleting a professional account, handing a child's profile to someone else.
- **Administration:** renaming or deleting specialties and cities, abuse reports.

## 15. Conclusion

### What works

We built the whole path of section 2, for nine kinds of users, on one application and one database, with the rules that matter checked in three places: the page, the API and the database. The features that make CareLink different, around medicines and the waiting room, work together with the appointments instead of beside them, and the privacy rules (the patient's choice, the audit log, what each role can't see) are part of every feature rather than added at the end.

### What we would do differently

*Proposed by Youssef from the session logs; change freely.*

- **Agree on the shared rules on day one.** The language of the app (French), the validation style and the look were decided after several features were built, and changing them later cost a full day of fixes.
- **Test the real AI early.** The prescription scan was built and tested with a stand-in, and the real test came last, when the account had no credit left.
- **Give each person their own database from the start.** One shared database made every migration a careful moment; local or temporary databases came later and removed the problem.
- **Keep pull requests independent.** Several features were built on top of each other's unmerged branches, so one delay held back the next.
- **Automate tests of the pages,** not only of the API: the browser checks were thorough but done by hand.

### What we learned

*Each of us writes a few lines here, in our own words.*

**Youssef.** The biggest technical lesson for me was that some rules can't be kept by the code alone. Two patients can ask for the same time at the same moment, and both checks pass before either is saved; only a rule in the database itself stops the double booking. I saw the same kind of problem again when I reviewed the laboratory feature: checking the patient's permission first and locking the record after left a small gap, and a test with two real connections proved it. Since then I look at the order of steps, not only at the steps.

Working with branches, pull requests and reviews taught me that the review is where most problems are found. It is also slower than I expected, so a feature is not finished when the code works but when someone else has read it. Sharing one database made us careful: one wrong command could have deleted both our work, so we wrote the rules down in the CLAUDE.md file and followed them.

Using an AI assistant made us much faster, but it did not decide anything for us. I still had to choose what to build, check that what it wrote matched what I wanted, and test it in the browser myself, as I did during the power cut. When it was wrong, it was usually confidently wrong, so I learned to verify claims against the code. If I started again, I would agree on the shared choices (the language, the look, the validation) on the first day, because changing them later cost us a full day.

**Oumayma.** I built the part of CareLink that I think makes it different: the medicines, the treatments, the pharmacies and the stock alerts. The hardest thing was not the code but deciding where the application must stop. A patient can follow a treatment, mark a dose as taken and be told when a medicine is back, but CareLink never chooses or changes a dose, and the prescription scan only reads: the patient checks what it found. Writing these limits down first made every later choice easier.

Building the appointment lifecycle as a state machine taught me to think in states and allowed steps instead of buttons. It also showed me that two people clicking at the same moment is a normal case, not a rare one: confirming two requests for one time at once could leave both open, and only a test with real connections proved it and proved the fix. Privacy worked the same way. A secretary sees the week of every doctor she works for, but never the reason of a day off or a note, and that rule had to be checked in the service, not only hidden on the page.

I also learned how much the small things count. Checking each page with the keyboard, at phone width and with an accessibility tool found problems I would never have seen with the mouse. Reviewing Youssef's and Khalil's pull requests, and having mine reviewed, taught me to explain my choices clearly and to test someone else's work instead of trusting the description. If I started again, I would test with the real AI service early, because the account had no credit when the test finally came, and I would keep each pull request independent, so one waiting review never blocks the next.

## Appendix A. Demo

*About 10 minutes. One person presents, the other clicks; change halfway. Accounts: doc 06, "Demo accounts". What to click and say at each step, with a picture of each: `documentation/demo-script.md`. Rehearsed on 21 December on a copy of the database: every step works.*

| # | Who | Show | Point to make |
|---|---|---|---|
| 1 | Visitor | Search a doctor by specialty, language and next free time | Useful without an account |
| 2 | Ines | Book a time of Dr Amira on another day | The request waits for an answer |
| 3 | Secretary | Confirm it, then check Ines in for **today's** 09:30 appointment | The secretary manages the front desk |
| 4 | Ines | Waiting room: her place and the estimate | Other patients are counted, never named |
| 5 | Dr Amira | Start and complete Sami's consultation, write the summary | Only the doctor can do this |
| 6 | Dr Amira | Confirm one of the two requests for 10:00 | The other is closed and that patient is told |
| 7 | Sami | Record with the new summary, then "Ma famille" and Lina | The patient decides who sees what |
| 8 | Sami | Treatment out of stock, other brand, pharmacy; then Salbudemo, which no pharmacy has: « Me prévenir quand il revient » | What makes CareLink different |
| 8b | Pharmacist | Save Salbudemo in the stock; Sami gets « Voir où le trouver » | One notice, at once |
| 9 | Sami | *If it was tried with the real AI:* photo of a made-up prescription, check what was read, see the stock | The AI only reads; the patient checks |
| 10 | Admin | Verify Dr Rania, then find them in the search; show « Statistiques » | Doctors are checked before patients see them; no patient is named |
| 11 | Visitor | The « Urgence » link in the footer: 190, 198, 197 | CareLink never delays an emergency |

**Prepare it:**

- On the morning of the demo, run `npm run db:seed`: the appointments are rebuilt around that day. **Tell each other first**, the database is shared.
- Rehearse as often as you like, then run `npm run db:seed` again: it removes every appointment between a demo patient and a demo doctor, with its summary. Use only the demo accounts. Another account with a confirmed appointment at a demo time (9:00 or 9:30 with Dr Amira, for example) would make the command fail, and one at 10:00 would block step 6.
- The demo data puts Sami in the waiting room only on a weekday. The 24th is a Thursday.
- **Step 6 only works before 10:00.** Later, the app rightly refuses to confirm a time that has passed. If the demo is after 10:00, prepare two requests for the same time on the next day, from Walid and Nour.
- Log in to each account in its own window before starting, and keep them open: logins are limited to 5 a minute, and the demo uses 8 accounts.
- The seed doesn't remove what someone added by hand while testing: check that Sami has no photo and no extra entry in his record or documents.
- Confirming a request when another asks for the same time opens the browser's "OK" box; whoever clicks presses OK.
- Load every page once before starting: the database sleeps when nobody uses it, and the first answer is slow.
- Plan B without internet: a recorded video of the same steps, and the screenshots.

## Before we hand it in

- [x] Docs 01, 02, 04 and 05 filled (21 December)
- [ ] Format: Markdown in the repository, and a PDF made from it on the 24th (our choice, 20 December)
- [ ] Every figure counted again, every outside claim with its source and date
- [ ] Screenshots show only demo accounts
- [ ] Demo rehearsed twice, with the time measured
- [ ] Both have read the whole report
