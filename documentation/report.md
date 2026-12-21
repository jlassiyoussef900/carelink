# CareLink: final report

> **This is an outline (2026-12-19), not the report yet.** Each section says who writes it, what to say and where the content already is. Replace the points with text, then delete the *Writer* and *Sources* lines, this note and "Before we hand it in".
> Proposed dates: first text by the evening of 22 December, each person reads the other's sections on the 23rd, final version on the 24th.

| Section | Writer (proposed) | Content so far |
|---|---|---|
| 1. Summary | Both, last | To write |
| 2. The idea | Youssef | First text (21 Dec), to read by Oumayma |
| 3. Who it helps | Youssef | First text (21 Dec), to read by Oumayma |
| 4. Existing solutions | Youssef | Table proposed by Oumayma in PR #29, to check (doc 02 is empty) |
| 5. What CareLink does | Each their features | Ready in doc 03, to shorten |
| 6. How it is used | Both | Screens in doc 11; use cases to write (doc 05 is empty) |
| 7. Architecture | Oumayma | Ready in doc 07 |
| 8. Design patterns | Oumayma | Ready in doc 08 |
| 9. Database | Oumayma | Ready in doc 06 |
| 10. Security and privacy | Youssef | First text (21 Dec), to read by Oumayma; the quality table can fill doc 04 |
| 11. Interface and accessibility | Oumayma | Ready in doc 11 |
| 12. Tests | Youssef | First text (21 Dec), to read by Oumayma; numbers to count again on the 23rd |
| 13. How we worked | Both | `CLAUDE.md`, doc 13, the pull requests |
| 14. Limits and future | Both | Listed below |
| 15. Conclusion | Both, last | To write |
| Appendix A. Demo | Both | Scenario below, to rehearse |

## 1. Summary

*Writer: both, once the rest is written. Half a page.*

- What CareLink is, in two sentences; the problem; what works today; what makes it different; what we learned.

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
| **Visitor** (no account) | Searches doctors, medicines, pharmacies and laboratories, and finds the emergency numbers |
| **Patient** | Finds a verified doctor and a free time without calling; knows their place in the queue; keeps their record, documents, treatments and expenses in one place; finds where a medicine is in stock, or is told when it is back |
| **Family** | A parent manages a child's profile; an adult opens chosen areas (appointments, treatments, record) to someone they trust, who must accept, and can take it back at any time |
| **Doctor** | Answers requests, sees the week, sets days off, writes private notes and follow-ups, and reads a patient's record only when the patient shares it |
| **Secretary** | Confirms and moves appointments, checks patients in, runs the waiting list, and sees the week of every doctor they work for |
| **Pharmacist** | Publishes the stock, the opening hours and the on-duty days of their pharmacy |
| **Laboratory** | Publishes its analyses with price and delay, and sends a result straight into the record of a patient who allowed it |
| **Administrator** | Verifies doctors before patients see them, manages accounts, pharmacies and laboratories, and reads the statistics and the history of changes |

Each role sees only what it needs. A secretary sees names, times and statuses, never a record, a note or the reason of a day off. A laboratory sees only the name and date of birth of the patients who allowed it. The administrator manages the platform but cannot open anyone's medical record, and the history of changes never says which patient was concerned.

## 4. Existing solutions

*Writer: Youssef. Sources: PR #29 (`docs/tunisia-comparison`), master brief, section 3.*

- A table: Med.tn, DabaDoc, TabibNet, Tobba.tn, ApothiCare, and CareLink, by feature.
- What we believe is different: medicines, pharmacies, treatments, documents and appointments together.
- **To check before writing it:** open each site, note the date, and say "we did not find" instead of "nobody does". A feature we did not see may still exist.

## 5. What CareLink does

*Writer: each person their own features. Source: doc 03 (the rules are numbered there).*

One short paragraph and one screenshot each:

- **Finding and booking:** search with filters and next free time, booking, moving, cancelling, reminders, notice when a time is freed.
- **At the clinic:** check-in, waiting list, place in the queue with an estimated wait, calendar, days off, notes and follow-ups.
- **Health information:** medical record shared by the patient, documents, family access.
- **Medicines:** search, stock, other brands of the same molecule, pharmacies and duties, treatments with reminders, prescription scan.
- **Platform:** accounts, verification of doctors, administration.

Say clearly: all people, stocks and pharmacies are invented, and CareLink never diagnoses, prescribes or changes a dose.

## 6. How it is used

*Writer: both. Sources: docs 03 and 11. This text also fills doc 05.*

Three stories, each with its steps and screenshots:

1. **A patient sees a doctor:** search, request, confirmation, check-in, waiting room, consultation, summary in the record.
2. **A parent helps a child:** child profile, booking for the child, notification to the parent.
3. **A patient finds a medicine:** treatment almost finished, notice, other brand, pharmacy that has it.

## 7. Architecture

*Writer: Oumayma. Source: doc 07.*

- The overview diagram: Next.js, NestJS, PostgreSQL on Neon.
- Why one application split into modules, and not microservices: two people, nine days.
- The path of one request, from the page to the database.
- Size on 19 December: 29 tables, 13 migrations, 100 API routes, 35 pages. *Count again on the 23rd.*

## 8. Design patterns

*Writer: Oumayma. Source: doc 08. For each: the problem, the pattern, one short piece of our code, what it gave us.*

- State machine (appointments), observer (notifications), modular monolith, dependency injection, guard, data mapper, DTO and validation.
- Best example to develop: the state machine, because the API, the buttons on the pages and the tests all use the same rules.

## 9. Database

*Writer: Oumayma. Source: doc 06.*

- The ER diagram, split by topic so that it can be read on paper.
- **Two people can't get the same time:** a constraint in the database refuses it, even when two requests arrive at the same moment. A test proves it.
- The other rules kept by the database: overlapping duties and days off, one current summary per appointment.

## 10. Security and privacy

CareLink holds health information, so we treated security as part of every feature, not as a final step. The detailed rules, route by route, are in doc 10; this section gives the principles and how they are built.

### Accounts and sessions

- **Passwords** are hashed with argon2id, which is slow on purpose, so a stolen hash is expensive to crack. The hash never leaves the API.
- **Sessions** are a signed token, valid 24 hours, kept in an `httpOnly` cookie that JavaScript cannot read. The roles are read from the database on every request, not from the token, so suspending an account takes effect at once.
- **Limits on tries:** 5 logins, 10 sign-ups and 5 family invitations a minute from one address. A wrong email and a wrong password give the same answer in about the same time, so nobody can test which emails have an account.
- **Forgotten password:** the link works once, for 30 minutes; the database keeps only a fingerprint of it, and a new password closes every open session. Since CareLink sends no real emails, the messages appear on a test page that only the developer's own computer can open.
- **Nobody chooses a professional role at sign-up.** Doctors are verified by the administrator before patients can see them; secretary, pharmacist and laboratory accounts are created by the administrator, and each creation is recorded.

### Role and ownership on every private route

Every private route checks two things: **the role** (only a doctor can answer a request) and **the ownership** (only *this* doctor, for *their* appointment). The role is checked before the route runs; the ownership is checked in the service, when the data is read. Someone who has no right to a record gets the same "not found" answer as for a record that doesn't exist, so the answer reveals nothing. Every request body is validated, and unknown fields are refused.

### Health information belongs to the patient

- **Medical record:** being a doctor opens nothing. The patient shares their record with a doctor they have seen, and can withdraw it at any time. Every reading by a doctor and every change is written in an audit log, in the same transaction, so there is no access without its line. Entries are never overwritten: a correction adds a new line and keeps the old one.
- **Documents** follow the same rule, one document at a time.
- **What each role does not see:** a secretary sees names, times and statuses, never a record, a note or the reason of a doctor's day off. A laboratory sees only the name and date of birth of the patients who allowed it, and cannot open a result again once sent. The administrator has no route to records, and the history they read never names the patient concerned, because a patient's name next to a doctor's already says who consults whom.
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

- French everywhere, one look, phone and computer.
- Keyboard, announced messages, contrast, checked with axe at three widths. Not checked with a real screen reader.
- One "before and after" picture of a page.

## 12. Tests

We tested at three levels. Every pull request says which of them were run, and the reviewer checks it.

| Level | What it checks | How many (21 December) |
|---|---|---|
| **Unit tests** | The rules on their own, without a database: which status can follow which, free times, opening hours, waiting estimates, refills | 164 tests in 25 files |
| **API tests (end to end)** | Real HTTP requests to the API, on a real PostgreSQL database: who may call a route, what is refused, what the database keeps | 371 tests in 32 files |
| **Browser checks** | Each new page, by hand and in a headless browser, at three widths (1280, 390 and 320 pixels), with the keyboard and the axe accessibility checker | Each feature, before its pull request |

*Count again on the 23rd.*

**How the API tests use the database.** Almost every test runs inside a transaction that is cancelled at the end, so it leaves nothing behind and the tests can share one database. Since the cancelled transactions leave nothing behind, we first ran them on the shared Neon database; later, to work in parallel, on a database on our own computer or a temporary copy of the Neon database (a Neon branch). The tests that need two connections at the same moment commit their rows with a unique tag and delete them afterwards.

**What we test first.** The rules where a mistake would hurt someone: two patients must never get the same time; a doctor without the patient's permission must not read a record; a secretary must not see a doctor's notes; a family member must not do more than the patient allowed. For each, there is a test that tries what should be refused and checks that it is.

### Two stories

**Two bookings at the same moment.** A patient could send the same request twice, for example by clicking twice on a slow connection. Each request checked that the patient had no other appointment at that time, found none, and was saved: two requests for one time. We wrote a test that sends both at exactly the same moment on two real connections; without a fix, it got two successes in 4 runs out of 4. The fix locks the patient's row during the check, so the second request waits, sees the first, and is refused (409). On top of that, the database itself refuses two accepted appointments of one doctor that overlap, whatever the code does. Oumayma later found the same kind of race when two requests for one time are confirmed at the same moment, and fixed it the same way: a test sends three confirmations at once, 20 times, and always gets one success and two refusals.

**The search that failed now and then.** The doctor search sometimes answered with an error, and only when the whole test suite ran at once. The cause: the database library reads a doctor's profile first, then the account in a separate query. When another test deleted a doctor between the two, the profile had no account any more, and the search answered with an error. The search now leaves such a doctor out, and a unit test checks it. The bug was real, not only in the tests: it could happen to a visitor the moment an account is deleted.

### What we did not test

No automatic tests of the web pages themselves (only the browser checks), no test with a real screen reader, and no load test with many users at once. The prescription scan and the document reading were tested with a stand-in for the AI service.

## 13. How we worked

*Writer: both. Sources: `CLAUDE.md`, doc 13, the pull requests.*

- Who built what (the plan tables in `CLAUDE.md`).
- One branch per feature, one pull request, reviewed by the other person. Show one review that found a real bug.
- **Exception to mention if asked:** PR #4 was merged by its author, without a review.
- Five important decisions and why (doc 13).
- **How we used AI:** we each worked with Claude, which wrote code, tests and documentation; we chose, tried and reviewed. The commits say so. *Check what the professor asks to declare.*

## 14. Limits and future

*Writer: both. Sources: "Future features" in `CLAUDE.md`, "Limits we accept" in doc 07, docs 10 and 13.*

- **Limits:** invented data; no real emails (they go to a test page); one API process; inviting a relative by email shows whether the account exists; a family member can't open the documents.
- **To confirm on the 23rd:** whether the prescription scan and the document reading were tried with the real AI. Until then, write that only a stand-in was tested.
- **Not built (group 2):** clinics, Arabic, a secretary's calendar for several doctors. Update this if one gets built.
- **Later:** real medicine and pharmacy data, teleconsultation, payments, CNAM, health data exchange.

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
