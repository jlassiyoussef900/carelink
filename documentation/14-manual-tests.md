# Manual tests

Date: 2026-12-21

Browser: Chromium-based integrated browser, with desktop and 390 px phone-width checks

Demo password: `CareLink123!` (public fake demo accounts)

The app was running locally at `http://localhost:3000` with the API at `http://localhost:4000/api` and connected to the shared Neon production branch.

## Test environment

- Desktop checks used the page at a full browser viewport, where the layout could span the normal multi-column screens.
- Phone checks used a 390 px-wide viewport. The home page reported 375 px of document and viewport width, so no horizontal overflow was observed.
- Tests used the fake demo accounts only. The new-account form was opened but not submitted, so no account or fake-data change was added during testing.
- PR branch checks used the running local app after switching branches. No database migration or seed command was run during these tests.

## Evidence convention

A result is `Pass` only when the expected page or state was visible in the browser and matched the tested requirement. It is `Blocked` when authentication or an external service prevented the check. A problem gets an issue only when it is reproduced on `main` and is observable to another person with the steps.

## Visitor

| What I did | What I expected | What happened | Result |
|---|---|---|---|
| Opened the home page | Public searches and links for doctors, medicines and pharmacies | The home page loaded with specialty/city search, medicine search, pharmacy links and the public emergency link | Pass |
| Opened `/abc` | A French 404 page instead of Next.js' default page | `/abc` showed "Page introuvable", with links to the home page and doctor search | Pass |
| Opened `/register` at 390 px | The account form fits on a phone | The patient/doctor form loaded and the page had no horizontal overflow | Pass |
| Checked the home page at 390 px | The layout fits the phone viewport | `documentElement.scrollWidth` was 375 and `clientWidth` was 375 | Pass |
| Opened `/doctors` | The public doctor search loads | The page title and h1 were "Trouver un médecin" | Pass |
| Opened `/medicines` | The public medicine search loads | The page title and h1 were "Médicaments" and "Trouvez votre médicament" | Pass |
| Opened `/pharmacies` | The public pharmacy search loads | The page title and h1 were "Pharmacies" and "Trouver une pharmacie" | Pass |
| Opened `/labs` | The public laboratory search loads | The page title and h1 were "Laboratoires" and "Laboratoires d'analyses" | Pass |
| Opened `/urgence` | The public emergency page loads | The page title and h1 were "Urgence" | Pass |

## New account

| What I did | What I expected | What happened | Result |
|---|---|---|---|
| Opened `/register` | A patient or doctor account can be created | The form loaded with patient/doctor choices, name, email, phone, password and password confirmation fields | Pass |
| Did not submit the form | No invented account should be added during manual testing | The form was not submitted; no demo data was changed | Pass |

## Patient

Account: `sami@carelink.test`

| What I did | What I expected | What happened | Result |
|---|---|---|---|
| Logged in | Redirect to the patient home page | Redirected to `/patient`, with "Bonjour Sami" | Pass |
| Checked the patient home | Next appointment, doses, notifications and quick links | It showed tomorrow's confirmed appointment, 4 doses, 11 unread notifications, treatments and quick links | Pass |
| Opened `/patient/expenses` | Expense totals and four Sami expenses | It showed 2026 totals, the add form and 4 expense cards | Pass |
| Checked a `to_send` expense on PR #70 | A 60-day CNAM deadline appears | The Lina consultation showed "À envoyer à la CNAM avant le 14 février 2027" | Pass |
| Checked sent, refused and reimbursed expenses on PR #70 | No CNAM deadline line for other statuses | No deadline line appeared on those cards | Pass |

## Doctor

Account: `dr.amira@carelink.test`

| What I did | What I expected | What happened | Result |
|---|---|---|---|
| Logged in | Redirect to the doctor dashboard | Redirected to `/doctor/dashboard`, with "Bonjour Dr Demo-Trabelsi" | Pass |
| Checked today's board | Today's appointments, requests and waiting room | It showed Sami and Ines confirmed, 2 pending requests, 2 unread notifications and an empty waiting room | Pass |

## Secretary

Account: `secretary@carelink.test`

| What I did | What I expected | What happened | Result |
|---|---|---|---|
| Logged in | Redirect to the front desk | Redirected to `/secretary`, with a doctor selector for Dr Amira and Dr Karim | Pass |
| Checked today's board | The selected doctor's appointments and requests | It showed confirmed appointments, 2 pending requests and an empty waiting room | Pass |
| Opened `/secretary/calendar` on `main` | The current and next weeks render | The 21-27 December 2026 week showed both doctors and appointments; the next week could be opened | Pass |
| Changed to next week on PR #71 with a delayed API response | The old title/cards do not stay visible while loading | The title changed to "Semaine", all week buttons disabled, and "Chargement…" replaced the day cards | Pass |

## Pharmacist

Account: `pharmacie@carelink.test`

| What I did | What I expected | What happened | Result |
|---|---|---|---|
| Logged in | Redirect to the pharmacy management page | Redirected to `/pharmacy` as Pharmacie Centrale | Pass |
| Checked stock, hours and duties | Stock controls, weekly hours and on-duty periods | Stock rows, 8 opening-hour groups, and one duty were visible | Pass |

## Laboratory

Account: `labo@carelink.test`

| What I did | What I expected | What happened | Result |
|---|---|---|---|
| Logged in | Redirect to the laboratory page | Redirected to `/lab` as Laboratoire Démo Pasteur | Pass |
| Checked patients, results and analyses | Send controls and existing results | Sami appeared as the authorized patient, 2 results were listed, and 4 analyses were editable | Pass |

## Admin

Account: `admin@carelink.test`

| What I did | What I expected | What happened | Result |
|---|---|---|---|
| Logged in | Redirect to administration | Redirected to `/admin` | Pass |
| Checked doctor, user and creation controls | Pending doctor, users and creation forms | Dr Rania appeared in the pending list, 22 users appeared across 2 pages, and secretary/specialty/city forms were visible | Pass |

## Problems found

No application defect was found during these browser tests.

The following items were status checks rather than runtime defects:

- PR #70 was not merged into `main`, so the CNAM deadline only appeared while testing the PR branch.
- PR #71 was not merged into `main`, so the stale-week loading fix only appeared while testing the PR branch.

No GitHub issue was opened because no problem was reproduced on `main`.
