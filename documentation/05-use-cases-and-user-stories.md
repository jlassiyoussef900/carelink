# Use cases and user stories

Written by Youssef and Oumayma (21 December 2026). Each story is "as …, I want …, so that …"; the rule numbers in brackets are those of doc 03, where the exact behaviour is written. Three longer use cases, step by step, are in section 6 of `documentation/report.md`: a patient sees a doctor, a parent helps a child, a patient finds a medicine.

## Visitor (no account)

| # | Story |
|---|---|
| V-1 | As a visitor, I want to search doctors by name, specialty, city, language and next free time, so that I find one without calling clinics (DS-1 to DS-8) |
| V-2 | As a visitor, I want to see a doctor's free times, so that I know when I could come before creating an account (BK-6) |
| V-3 | As a visitor, I want to search a medicine and see the pharmacies that have it, so that I don't go from pharmacy to pharmacy (ME-1 to ME-4, PH-4) |
| V-4 | As a visitor, I want to find pharmacies open now or on duty, and laboratories near me (PH-1 to PH-3, LB-1) |
| V-5 | As anyone, I want the emergency numbers one touch away, so that CareLink never delays a call to 190 (EM-1 to EM-4) |

## Patient

| # | Story |
|---|---|
| P-1 | As a patient, I want to request a free time and be told when the clinic confirms it (BK-1 to BK-5) |
| P-2 | As a patient, I want to see my coming appointments and my history, and cancel or move one, so that the time can go to someone else (PD-1 to PD-4, RS-1 to RS-6) |
| P-3 | As a patient, I want reminders before my appointment, and to be told when an earlier time comes free (RM-1 to RM-3) |
| P-4 | As a patient in the waiting room, I want my place in the queue and an estimated wait, so that I know whether I can step out (WR-1 to WR-4) |
| P-5 | As a patient, I want to keep my conditions, allergies and vaccinations in one record, and choose which doctor sees it, so that my history follows me (MR-1 to MR-6) |
| P-6 | As a patient, I want to keep my documents and share one with a doctor, and receive my lab results in the same place (DO-1 to DO-5, LB-3 to LB-5) |
| P-7 | As a patient, I want reminders for each dose of my treatment and a warning before it runs out, with where to find it (TR-1 to TR-8) |
| P-8 | As a patient, I want to be told when a missing medicine is back in a pharmacy (SA-1 to SA-4) |
| P-9 | As a patient, I want a photo of my prescription read for me, and to check it myself before anything is used (PS-1 to PS-5) |
| P-10 | As a patient, I want to note what I paid and follow my CNAM refund, with the last day to send it (EX-1 to EX-6) |
| P-11 | As a patient, I want to reset a forgotten password, add a photo and delete my account (AC-1 to AC-7) |

## Family

| # | Story |
|---|---|
| F-1 | As a parent, I want a profile for my child, so that I book, follow treatments and keep a record for them (FA-1, FA-2) |
| F-2 | As an adult, I want to let a relative help me with chosen areas only, and take it back at any time (FA-3 to FA-5) |
| F-3 | As someone who helps, I want each page to say clearly whose information it shows (FA-6) |

## Doctor

| # | Story |
|---|---|
| D-1 | As a doctor, I want my profile verified and my usual week of consultations set, so that patients can book me (DP-1, DP-2, AV-1 to AV-6) |
| D-2 | As a doctor, I want the requests to answer and today's patients on one page, with only the steps possible now (DD-1 to DD-6, AL-1, AL-2) |
| D-3 | As a doctor, I want a week calendar, days off, private notes and a list of follow-ups (CA-1 to CA-4) |
| D-4 | As a doctor, I want to read the record a patient shared with me and write a summary of the consultation (MR-4, MR-5) |
| D-5 | As a doctor, I want to add my secretaries, so that they run the front desk for me (SE-1) |

## Secretary

| # | Story |
|---|---|
| S-1 | As a secretary, I want to confirm, move and cancel appointments for the doctors I work for (SE-2, SE-3, RS-3) |
| S-2 | As a secretary, I want to check patients in and see the waiting list in order of arrival (SE-4) |
| S-3 | As a secretary, I want the week of all my doctors on one page, without anything medical (SE-7, SE-8) |

## Pharmacist and laboratory

| # | Story |
|---|---|
| PH-S1 | As a pharmacist, I want to update my stock, hours and on-duty days, so that patients find the right pharmacy (PH-5) |
| L-S1 | As a laboratory, I want to publish my analyses with price and delay, and send a result to a patient who allowed me (LB-1 to LB-5) |

## Administrator

| # | Story |
|---|---|
| A-1 | As the administrator, I want to verify each doctor before patients see them (AD-1, AD-2) |
| A-2 | As the administrator, I want to suspend an account and create staff, pharmacy and laboratory accounts (AD-3, AD-4) |
| A-3 | As the administrator, I want statistics and the history of sensitive actions, without any patient named (AD-7, AD-8) |
