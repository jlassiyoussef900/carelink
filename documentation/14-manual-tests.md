# Manual tests

Date: 2026-12-21

Branch: `docs/manual-tests` (PR #73)

Browser: Chromium (Google Chrome), desktop viewport and a 390 px phone viewport

Demo password: `CareLink123!` (fake demo accounts)

The app was running locally at `http://localhost:3000` with the API at `http://localhost:4000/api` and connected to the shared Neon demo branch. No database migration or seed command was run during these tests. Only the fake demo accounts were used; the new-account form was opened but not submitted, so no account or fake-data change was added during testing.

## How the results were recorded

Each check was run in a real browser. A check is marked `Pass` only when the expected page or state was visible and matched the requirement. Amounts are shown the way the app displays them (for example `30 000,000 DT`).

The eight scenarios from the review were run end to end. After testing, the demo was returned to a clean state: Sami's expenses are back to the four seed entries and Ines's test booking was cancelled, so no upcoming appointment remains.

## 1. Booking, confirmation, move and cancellation (Ines)

Account: `ines@carelink.test`. Doctor: Dr Amira Demo-Trabelsi.

| What I did | What I expected | What happened | Result |
|---|---|---|---|
| Opened Dr Amira's profile and booked a free slot on Tuesday 22 December 2026 at 09:00 | A pending request is created and the patient is told the doctor must confirm it | The page showed "Demande envoyée. Le Dr Amira Demo-Trabelsi doit la confirmer." | Pass |
| The secretary logged in, opened the 22 December board and confirmed Ines's request | The appointment becomes confirmed | The board card read "Ines Demo-Bouzid, Mardi 22 décembre, 09:00 à 09:30, Confirmer/Refuser"; after confirming, the appointment was confirmed | Pass |
| Ines opened Mes rendez-vous | The confirmed appointment is listed with the actions to move or cancel it | The card showed "Mardi 22 décembre 2026, 09:00 à 09:30, Confirmé" with Annuler and Déplacer | Pass |
| Ines clicked Déplacer, chose 09:30 and requested the move | A move request is created and the patient is told the appointment stays as it is until the cabinet accepts | The page showed the new slots and "Votre rendez-vous reste prévu tant que le cabinet n'a pas accepté la nouvelle heure"; the move request was submitted | Pass |
| Ines cancelled the appointment | The cancellation is confirmed and the appointment leaves the upcoming list | The dialog said "Annuler le rendez-vous avec Dr Amira Demo-Trabelsi, mardi 22 décembre 2026 à 09:00"; after confirming, the appointment was cancelled and Mes rendez-vous showed "Aucun rendez-vous à venir" | Pass |
| Ines opened Notifications | A notification about the appointment is visible | The notifications page showed a message about the Amira appointment | Pass |
| Cleanup | The demo should not keep test bookings | The test booking was cancelled and no upcoming Amira appointment remained. Earlier cancelled 22 December entries remain in the history from previous test runs | Pass |

## 2. Sami expenses: invalid amount, add, edit and delete

Account: `sami@carelink.test`. Seed state: four expenses (16 December Lina consultation 60,000 DT À envoyer; 10 December analyses 30,000 DT Envoyé; 23 October medicines 23,450 DT Refusé; 21 October consultation 50,000 DT Remboursé with 35,000 DT received).

| What I did | What I expected | What happened | Result |
|---|---|---|---|
| Opened Mes dépenses | The four seed expenses and the totals are shown | The page showed four cards and the 2026 totals | Pass |
| Submitted the amount `abc` | The invalid amount is rejected and no expense is added | A validation alert was shown and the card count stayed at 4 | Pass |
| Added 25,000 DT with the payee "Cabinet test Khalil" | A new expense card is created | The count went from 4 to 5; the new card read "Consultation 21 décembre 2026 · Cabinet test Khalil 25 000,000 DT À envoyer" | Pass |
| Edited that card to 30,000 DT | The amount is saved on the same card | The card showed "30 000,000 DT" after the edit | Pass |
| Deleted the test card | The card is removed and the demo returns to the seed state | The count went from 5 back to 4 | Pass |
| Cleanup | No test expense should remain | The count was 4, matching the four seed entries | Pass |

Note: an expense added through the form displays its amount with a space as the thousands separator and three decimals (`30 000,000 DT`), while seed entries display `60,000 DT`. This is a formatting inconsistency, not a failure of the checked flow.

## 3. Family "Pour qui ?" on Rendez-vous

Account: `sami@carelink.test`.

| What I did | What I expected | What happened | Result |
|---|---|---|---|
| Opened Mes rendez-vous and changed the "Pour qui ?" selector from Moi to Lina | The page switches to Lina's context and shows the related prompt | The page showed the "agissez pour Lina" prompt/context | Pass |

## 4. Medicine search and "Où le trouver" (Sami)

Account: `sami@carelink.test`.

| What I did | What I expected | What happened | Result |
|---|---|---|---|
| Opened /medicines and searched `amoxicilline` | Matching medicines are listed | The results included Amoxidemo 1 g, Moxifict 1 g and Amoxitest 1 g | Pass |
| Opened a real result (Amoxidemo 1 g, not the scanner page) | The medicine detail page opens | The detail page loaded for Amoxidemo 1 g | Pass |
| Checked the "Où le trouver" section | Pharmacy locations and availability are shown | The section showed Pharmacie Centrale Tunis (open, low stock) and the city search | Pass |

## 5. Admin: find Dr Rania to verify

Account: `admin@carelink.test`.

| What I did | What I expected | What happened | Result |
|---|---|---|---|
| Opened /admin and selected the "À vérifier" tab | Pending doctors are listed with an action to verify | Dr Rania appeared in the pending list and a "Vérifier" button was present (not clicked) | Pass |

## 6. Phone at 390 px

| What I did | What I expected | What happened | Result |
|---|---|---|---|
| Ran the doctor search and booking flow at 390 px | No horizontal overflow | On /doctors, `scrollWidth - clientWidth` was 0 px; the booking box also had 0 px overflow | Pass |

## 7. PR #70 CNAM deadline check (branch)

PR #70 was not merged into `main` when these tests ran, so this check was made on the PR branch.

| What I did | What I expected | What happened | Result |
|---|---|---|---|
| Checked a `to_send` Lina expense | A 60-day CNAM deadline appears | The card showed "À envoyer à la CNAM avant le 14 février 2027" | Pass |
| Checked sent, refused and reimbursed expenses | No CNAM deadline line for those statuses | No deadline line appeared on those cards | Pass |

## Other smoke checks

| What I did | What I expected | What happened | Result |
|---|---|---|---|
| Opened `/abc` | A French 404 page instead of the Next.js default | "/abc" showed "Page introuvable" with links to the home page and doctor search | Pass |
| Opened `/register` at 390 px | The account form fits on a phone | The patient/doctor form loaded with no horizontal overflow | Pass |
| Opened `/doctors`, `/medicines`, `/pharmacies`, `/labs` and `/urgence` | Each public page loads with its expected heading | The pages loaded with their expected titles and headings | Pass |
| Opened the patient home as Sami | The home shows the next appointment, doses, notifications and quick links | The patient home loaded with those sections | Pass |
| Opened the doctor dashboard as Dr Amira | Today's board, requests and notifications are shown | The dashboard loaded with the expected board and notifications | Pass |
| Opened the secretary board | The doctor selector and the selected doctor's appointments/requests are shown | The board loaded with the expected appointments and requests | Pass |
| Opened the pharmacist page | Stock, hours and on-duty controls are shown | The page loaded with stock rows, opening hours and a duty | Pass |
| Opened the laboratory page | Patients, results and analyses are shown | The page loaded with the authorized patient, results and editable analyses | Pass |
| Opened the admin page | Doctor, user and creation controls are shown | The page loaded with the pending doctor, users and creation forms | Pass |

## Problems found

No application defect was reproduced on `main` during these tests.

- The CNAM deadline check (section 7) was run on the PR #70 branch because PR #70 was not merged into `main` at test time.
- The stale-week loading row from PR #71 was removed from this report per the review; PR #71 was not merged, so no claim is made about it here.

No GitHub issue was opened because no failure was reproduced on `main`.