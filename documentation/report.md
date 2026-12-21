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
| 10. Security and privacy | Youssef | Ready in doc 10; the other quality goals to write (doc 04 is empty) |
| 11. Interface and accessibility | Oumayma | Ready in doc 11 |
| 12. Tests | Youssef | Doc 12, to complete |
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

*Writer: Youssef. Source: doc 10. The other quality goals fill doc 04.*

- Passwords, sessions, limits on tries, forgotten password.
- Role **and** ownership are checked on every private route.
- A doctor reads a record only after the patient shares it, and each reading is recorded.
- Family access: an adult chooses the areas and the family member accepts; it can be withdrawn at any time. A child has no account, so the parent confirms being the guardian. The history says who really acted.
- What leaves CareLink: the photo of a prescription or the document to read goes to an AI service, only when the user asks, and the pages say so.
- Don't write that CareLink complies with the law or is approved: nobody checked that.

## 11. Interface and accessibility

*Writer: Oumayma. Source: doc 11.*

- French everywhere, one look, phone and computer.
- Keyboard, announced messages, contrast, checked with axe at three widths. Not checked with a real screen reader.
- One "before and after" picture of a page.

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
