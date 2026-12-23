# API specification

Base URL: `http://localhost:4000/api`. Bodies are JSON. Each person documents their own endpoints.

Errors look like this; `message` is a list of strings when the request is invalid:

```json
{ "statusCode": 404, "message": "Médecin introuvable", "error": "Not Found" }
```

## Authentication

Logging in or registering sets the httpOnly cookie `carelink_token` (24 hours). Browsers send it automatically: the web app calls the API through `apiFetch()` / `api()` in `apps/web/src/lib/api.ts`, which uses `credentials: 'include'`. Other clients can send `Authorization: Bearer <token>` instead.

| Method and path | Who | Body | Success | Errors |
|---|---|---|---|---|
| `POST /auth/register` | Anyone | `email`, `password` (8–72), `firstName`, `lastName`, `phone?`, `role` (`patient` or `doctor`) | 201 + user, cookie set | 400 invalid, 409 email taken, 429 more than 10 tries a minute |
| `POST /auth/login` | Anyone | `email`, `password` | 200 + user, cookie set | 400 invalid, 401 wrong email or password, 429 more than 5 tries a minute |
| `POST /auth/logout` | Anyone | none | 204, cookie cleared | none |
| `GET /auth/me` | Logged in | none | 200 + user | 401 not logged in or session expired |

**User:** `{ id, email, firstName, lastName, phone, roles: ["patient" | "doctor" | "secretary" | "admin"], hasDoctorProfile }`. Emails are saved in lowercase.

### Protecting a route (for other features)

`SessionGuard` runs on every route: when a valid token is sent, it puts the user in `request.user`. It never refuses a request itself. Protect a route in one of two ways:

```ts
// 1. One role, short form (used by the doctor profile routes)
@Get('me')
getOwn(@CurrentUser('doctor') user: AuthUser) {} // from common/current-user.ts: 401 or 403 by itself

// 2. Several roles, or the full user (email, names...): import AuthModule in your module
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('doctor', 'secretary')
@Get('mine')
mine(@CurrentUser() user: AuthUser) {} // from auth/current-user.decorator.ts
```

Not logged in gives 401, wrong role gives 403. Ownership (for example "this appointment is mine") is checked in each feature's service.

## Doctor profiles

| Method and path | Who | Answer |
|---|---|---|
| `GET /specialties` | Anyone | `[{ id, name, nameAr }]` |
| `GET /cities` | Anyone | `[{ id, name, nameAr, governorate }]` |
| `GET /doctors/:id` | Anyone | Public profile of a verified doctor. 404 if pending, rejected or suspended |
| `GET /doctors/me` | Doctor | Own profile. 404 if not created yet |
| `PUT /doctors/me` | Doctor | Creates or replaces the own profile |

**Public profile:** `id`, `firstName`, `lastName`, `bio`, `clinicAddress`, `specialty`, `city`.
**Own profile:** the same, plus `licenseNumber` and `verificationStatus` (`pending`, `verified` or `rejected`).

**Body of `PUT /doctors/me`:**

| Field | Rule |
|---|---|
| `specialtyId`, `cityId` | Required, must exist |
| `licenseNumber` | Required, 3 to 50 characters, saved in capitals |
| `bio` | Optional, up to 1000 characters |
| `clinicAddress` | Optional, up to 200 characters |

It replaces the whole profile, so an optional field that is left out is cleared. Unknown fields are refused, which stops a doctor from sending `verificationStatus`.

| Error | When |
|---|---|
| 400 | Invalid body, or unknown specialty or city |
| 401 | Not logged in |
| 403 | Logged in, but not as a doctor |
| 409 | Licence number already used |

## Doctor search

`GET /doctors?q=&specialtyId=&cityId=&language=&consultationType=&within=&sort=&page=`. Anyone, no login.

| Parameter | Rule |
|---|---|
| `q` | Optional, at most 100 characters and 5 words. Each word must be in the first or last name (case ignored) |
| `specialtyId`, `cityId` | Optional whole numbers (digits only, up to 2147483647). An id that doesn't exist gives no results |
| `language` | Optional: `ar`, `fr`, `en`, `it` or `de` |
| `consultationType` | Optional: `clinic` or `home` |
| `within` | Optional: `1`, `3` or `7`. Only doctors with a free slot within these days, today included |
| `sort` | Optional: `name` (default) or `nextSlot`, the earliest free slot first and doctors without one last |
| `page` | Optional, from 1 to 1000 (default 1). 20 results per page |

An empty value (`?cityId=`) means "no filter". Unknown parameters are refused.

**Answer:** `{ items, total, page, pageSize }`. Each item has the public profile fields: `id`, `firstName`, `lastName`, `bio`, `clinicAddress`, `languages`, `consultationTypes`, `specialty`, `city`, `photoId`, and `nextSlot` (the start of the next free slot within 14 days, or null).

`PUT /doctors/me` also takes `languages` (default none) and `consultationTypes` (at least one, default `["clinic"]`).

| Error | When |
|---|---|
| 400 | Another value for `language`, `consultationType`, `within` or `sort`, `page` or an id is not a whole number in range, more than 5 words, more than 100 characters, a NUL character in `q`, or an unknown parameter |

## Availability

| Method and path | Who | Answer |
|---|---|---|
| `GET /doctors/me/availability` | Doctor | `{ slotMinutes, periods }` |
| `PUT /doctors/me/availability` | Doctor | Replaces the whole week and returns it |
| `GET /doctors/:id/slots?from=2026-12-21&days=7` | Anyone | Free slots in time order: `[{ startsAt, endsAt }]`, in UTC |

**Week:** `{ "slotMinutes": 30, "periods": [{ "weekday": 1, "startMinute": 540, "endMinute": 720 }] }`. `weekday` goes from 1 (Monday) to 7 (Sunday). Minutes count from midnight in Tunis, so 540 is 09:00 and an `endMinute` of 1440 is midnight at the end of the day. `slotMinutes` is between 5 and 240.

**Slots:** `from` is a date in Tunis (today by default) and `days` is between 1 and 31 (7 by default).

| Error | When |
|---|---|
| 400 | Overlapping periods, a period shorter than one appointment, invalid dates or an unknown parameter |
| 401, 403 | Not logged in, or not a doctor |
| 404 | The doctor has no profile yet, or (for slots) isn't visible to patients |

## Appointments

| Method and path | Who | Answer |
|---|---|---|
| `GET /appointments/:id` | Its patient, its doctor or the doctor's secretary | The appointment |
| `PATCH /appointments/:id/status` | Same | The appointment with its new status |
| `GET /doctors/me/dashboard?date=2026-12-21` | Doctor | `{ date, appointments, requests, waiting }` |
| `GET /secretary/doctors/:doctorId/dashboard?date=2026-12-21` | Secretary of this doctor | Same. 404 for any other doctor |

**Body:** `{ "status": "confirmed" }`. Possible values: `confirmed`, `cancelled`, `checked_in`, `in_progress`, `completed`, `no_show`. Refusing a request is `cancelled`.

**Confirming** also cancels the doctor's other `pending` requests that overlap this time, in the same transaction. Each of those patients gets an `appointment_cancelled` notification that says the time went to someone else.

**Appointment:** `{ id, startsAt, endsAt, status, checkedInAt, doctor: { id, firstName, lastName, specialty }, patient: { id, firstName, lastName }, nextStatuses }`.
`nextStatuses` lists what this user can do right now, so a page only needs to show a button for each of them.

**Dashboard:** `appointments` are those of one day in Tunis (today by default), without requests, cancelled or rescheduled ones. `requests` are all the `pending` ones, whatever their day. `waiting` are the patients who arrived today and haven't been seen, in order of arrival.

| Error | When |
|---|---|
| 400 | Unknown status or invalid date |
| 401 | Not logged in |
| 403 | Not a patient, doctor or secretary, or this step belongs to the other person |
| 404 | Doesn't exist, or belongs to other people |
| 409 | Step not possible from this status or at this time, time already taken, or changed by someone else at that moment |

## Booking

`POST /appointments`. Logged-in patient only.

Body: `{ "doctorId": "<uuid>", "startsAt": "2030-01-07T08:00:00.000Z" }`. Unknown fields are refused. `startsAt` needs a time zone (`Z` or `+01:00`). The end comes from the doctor's slot length.

**Answer (201):** the appointment, the same shape as `GET /appointments/:id`, with `status: "pending"` and `nextStatuses: ["cancelled"]`. The doctor gets an `appointment_requested` notification.

Messages are in French.

| Error | When |
|---|---|
| 400 | Invalid body |
| 401 | Not logged in |
| 403 | Not a patient (no patient role or no patient profile) |
| 403 | "Vous ne pouvez pas prendre rendez-vous avec vous-même": a doctor booking with their own profile |
| 404 | "Médecin introuvable": unknown, unverified or suspended doctor |
| 409 | "Ce créneau n’est plus disponible": not a free slot (taken, past, outside the schedule, not on the slot grid) |
| 409 | "Vous avez déjà un rendez-vous à cette heure": the patient has an active appointment that overlaps this time, even partly |

How it stays correct with two requests at once: the patient's row is locked (`SELECT … FOR UPDATE`) while the check and the insert run, so a second request of the same patient waits and then sees the first. An e2e test sends two requests at the same moment and expects one 201 and one 409; without the lock it got two 201s.

## Rescheduling

`POST /appointments/:id/reschedule`. The patient of the appointment, its doctor, or that doctor's secretary.

Body: `{ "startsAt": "2030-01-07T09:00:00.000Z" }`, a free slot of the same doctor (same rules as booking). Unknown fields are refused.

| Who | Moves | Answer (201): the new appointment |
|---|---|---|
| Patient | their `pending` request | `pending`. The old one is `rescheduled` at once |
| Patient | their `confirmed` appointment | `pending`: a move request. The old one stays `confirmed` until the clinic confirms the new one |
| Doctor or secretary | a `confirmed` appointment | `confirmed`. The old one is `rescheduled`; other requests for the new time are closed, as for a confirmation |

Accepting or refusing a move request is the usual `PATCH /appointments/:id/status`. Confirming it gives up the old time in the same transaction (409 "Le rendez-vous à déplacer vient de changer" if the old one isn't confirmed any more). Refused, withdrawn or closed, it lets go of the old appointment, which can be moved again.

**New fields of every appointment:** `canReschedule` (this user can move it now); `movedFrom` (`{ id, startsAt, status }` of the appointment this one moves; still `confirmed` means a move request); `movedTo` (on a `rescheduled` one, where it went); `pendingMove` (a move request waiting for an answer).

**Notifications** (`appointment_rescheduled` unless said): move asked → the clinic, "Demande de déplacement d’un rendez-vous."; withdrawn → the clinic (`appointment_cancelled`); moved by the clinic → the patient, "Votre rendez-vous a été déplacé."; accepted → the patient (`appointment_confirmed`); refused → the patient (`appointment_cancelled`), "… votre rendez-vous reste à l’heure prévue."

| Error | When |
|---|---|
| 400 | Invalid id or body |
| 401 | Not logged in |
| 403 | "Seul le patient peut déplacer une demande": the clinic moving a request |
| 404 | Doesn't exist, or belongs to other people |
| 409 | Started, not movable from this status, a move already waiting, the same time, not a free slot, or the patient has another appointment then |

## Patient dashboard

`GET /patients/me/appointments`. Logged-in patient only. No query parameters (an unknown one is refused).

**Answer (200):** `{ upcoming, history }`, two lists of appointments in the usual shape (see Appointments), with the patient's `nextStatuses`.
- `upcoming`: status `pending`, `confirmed`, `checked_in` or `in_progress`, and not ended yet. Soonest first.
- `history`: all the others. Newest first, at most 20.

A user with the `patient` role but no patient profile gets two empty lists. Cancelling uses `PATCH /appointments/:id/status` with `{ "status": "cancelled" }`.

| Error | When |
|---|---|
| 400 | Unknown query parameter |
| 401 | Not logged in |
| 403 | Not a patient |

## Secretaries

| Method and path | Who | Body | Success |
|---|---|---|---|
| `GET /doctors/me/secretaries` | Doctor | none | `[{ id, firstName, lastName, email }]` |
| `POST /doctors/me/secretaries` | Doctor | `{ email }` | 201 + the secretary. Adding someone twice changes nothing |
| `DELETE /doctors/me/secretaries/:id` | Doctor | none | 204 |
| `GET /secretary/doctors` | Secretary | none | `[{ id, firstName, lastName, specialty }]` |
| `GET /secretary/calendar?week=YYYY-MM-DD` | Secretary | none | `{ weekStart, previousWeek, nextWeek, doctors, days }`: the Monday-to-Sunday week that holds `week` (today when absent), for every doctor who added this secretary. `doctors` as in `GET /secretary/doctors`. Each day: `date`, `weekday`, `doctors` (`{ doctorId, dayOff, hours }`, one per doctor; `dayOff` is true or false, never the reason) and `appointments` (`id`, `doctorId`, `startsAt`, `endsAt`, `status`, `patient` name; not the cancelled or moved ones). 400 for a wrong date or an unknown parameter, 403 for other roles |

Adding answers 404 when no active secretary account has this email, or when the doctor has no profile yet. The answer is the same for a patient's email, so it can't be used to find out who has an account.

## Notifications

| Method and path | Who | Body | Success |
|---|---|---|---|
| `GET /notifications` | Logged in | none | `{ unread, notifications }`, the latest 50, newest first. `person` is the child it is about (`{ patientId, firstName, lastName }`), or null |
| `POST /notifications/read` | Logged in | `{ ids }`, 1 to 100 | 204. Ids of other people's notifications are ignored |

## Admin

Every route is for admins only: 401 without login, 403 for any other role. Every change writes one row to `audit_logs` (`actor_id`, `action`, `resource_type`, `resource_id`) in the same transaction. Setting the status something already has changes nothing: no notification, no audit row.

| Method and path | Body or query | Success |
|---|---|---|
| `GET /admin/doctors` | `?status=pending` (default), `verified` or `rejected` | `[{ id, licenseNumber, verificationStatus, createdAt, specialty, city, user: { id, email, firstName, lastName, status } }]`, oldest first |
| `PATCH /admin/doctors/:id/verification` | `{ status: "verified" \| "rejected" }` | The doctor, same shape. Notifies them (`doctor_verified` / `doctor_rejected`). 404 for an unknown id |
| `GET /admin/users` | `?q=&role=&page=` | `{ items: [{ id, email, firstName, lastName, status, createdAt, roles }], total, page, pageSize }`, 20 per page, newest first. Every word of `q` must be in the first name, last name or email |
| `PATCH /admin/users/:id/status` | `{ status: "active" \| "suspended" }` | The user. 403 when an admin suspends themselves, 404 for an unknown id |
| `POST /admin/secretaries` | `{ firstName, lastName, email, password }` (password 8 to 72) | 201 + the user. 409 if the email is taken |
| `POST /admin/specialties` | `{ name, nameAr? }` | 201 + the specialty. 409 for a duplicate name |
| `POST /admin/cities` | `{ name, governorate, nameAr? }` | 201 + the city. 409 for a duplicate name in the same governorate |
| `GET /admin/insights` | `?days=7`, `30` (default) or `90` | `{ now: { accounts, doctorsToVerify, pharmacies, labs, clinics }, appointments: { total, completed, cancelled, missed, other, byDay: [{ day, count }] }, specialties: [{ name, count }] }`. Totals only, by the day of the appointment in Tunis, without those that were moved |
| `GET /admin/history` | `?type=&from=&to=&page=`, `type`: `health`, `accounts`, `family` or `lists`; days in Tunis, both included | `{ items: [{ id, createdAt, action, actor }], total, page, pageSize }`, 20 per page, newest first. `actor`: `{ role, name }`, or null for the system or a deleted account. `name` is null unless it is a professional at work; a professional who acts as a patient or for a relative has the role `patient` |

Audit actions: `doctor.verified`, `doctor.rejected`, `user.suspended`, `user.reactivated`, `secretary.created`, `specialty.created`, `city.created`.

## Medicines

| Method and path | Who | Success |
|---|---|---|
| `GET /medicines?q=amoxicilline` | Everyone | `{ items, total }`, 20 items at most, by name. Without `q`: all of them |
| `GET /medicines/:id` | Everyone | One medicine with `alternatives`, those in stock first |

A medicine is `{ id, name, molecule, dosage, form, stock, stockUpdatedAt }`, where `stock` is `available`, `low` or `out_of_stock`. Every word of `q` must be in the brand or the molecule. 400 for an unknown parameter or a text over 100 characters, 404 for an unknown id.

## Pharmacies

| Route | Who | Answer |
|---|---|---|
| `GET /pharmacies?cityId=1&q=lac&open=true&duty=true&medicineId=…&page=1` | Everyone | `{ items, total, page, pageSize }`, 20 a page, by name. Every filter is optional |
| `GET /pharmacies/:id` | Everyone | One pharmacy with `hours` and the `duties` of the next 14 days |
| `GET /pharmacies/mine` | Pharmacist | The pharmacies they work in |
| `GET /pharmacies/:id/manage` | Pharmacist of it | Same as above with every coming duty and the `stock` |
| `PUT /pharmacies/:id/hours` | Pharmacist of it | `{ hours: [{ weekday: 1, opensAt: "08:00", closesAt: "13:00" }] }` replaces the week. Answers like `manage` |
| `POST /pharmacies/:id/duties` | Pharmacist of it | `{ date: "2026-12-20", from: "20:00", to: "08:00" }`: ends the next day when `to` is not after `from`. 201 with `{ id, startsAt, endsAt }` |
| `DELETE /pharmacies/:id/duties/:dutyId` | Pharmacist of it | 204 |
| `PUT /pharmacies/:id/stock/:medicineId` | Pharmacist of it | `{ status: "low" }`. Answers `{ status, updatedAt, medicine }` |
| `DELETE /pharmacies/:id/stock/:medicineId` | Pharmacist of it | 204 |
| `POST /pharmacies` | Admin | `{ name, cityId, address, phone?, pharmacist: { firstName, lastName, email, password } }`. 201 with the pharmacy and `pharmacists` |
| `POST /pharmacies/:id/pharmacists` | Admin | `{ firstName, lastName, email, password }`. 201 with the account |

A pharmacy is `{ id, name, address, phone, city, openNow, onDutyNow, closesAt, duty }`. `closesAt` is the end of the hours running now (`"24:00"` is midnight); `duty` is the duty running now or the next one within 24 hours. With `medicineId`, only pharmacies that have it (available or low) and a `stock` field. `open=true`: in its hours or on duty now. `duty=true`: on duty now or within 24 hours.

Errors: 400 for a bad parameter or body (two ranges of one day that overlap, a duty already over or more than 90 days ahead, an unknown city), 401 or 403 for the wrong person, 404 for a pharmacy the pharmacist doesn't work in (the same as one that doesn't exist), an unknown medicine or duty, 409 for an overlapping duty or an email already used.

## Stock alerts

| Route | Who | Answer |
|---|---|---|
| `GET /stock-alerts` | Patient | Their waiting alerts, newest first: `[{ createdAt, medicine: { id, name, molecule, dosage, form } }]` |
| `PUT /stock-alerts/:medicineId` | Patient | 204, also when it exists already |
| `DELETE /stock-alerts/:medicineId` | Patient | 204, also when there was none |

Errors: 400 for an id that isn't a UUID, or with `X-Patient-Id` (a family member can't ask for someone else), 401 without login, 403 for another role, 404 for an unknown medicine, 409 when a pharmacy already has it or the patient already waits for 20 medicines.

The notice is a notification of type `stock_back` with `medicineId`, written by `PUT /pharmacies/:id/stock/:medicineId` when the status is `available` or `low`, in the same transaction.

## Treatments

Patient only (401 without login, 403 for other roles). Another patient's treatment answers 404.

| Method and path | Body | Success |
|---|---|---|
| `GET /treatments` | | `{ today, current, finished }`. `finished`: the latest 20 stopped or ended |
| `POST /treatments` | `{ medicineId?, name, dose, times: ["08:00", …], startDate, endDate?, instructions?, unitsLeft?, unitsPerDose? }` | 201 and the treatment. 404 for an unknown `medicineId` |
| `PATCH /treatments/:id` | `{ unitsLeft }` (a number, or `null` to stop counting) | The treatment. A new "running out" notice can be sent later |
| `POST /treatments/:id/stop` | | 201 and the treatment. 409 if already stopped |
| `PUT /treatments/:id/intakes` | `{ scheduledAt, status: "taken" \| "missed" \| null }` | The treatment. 400 if `scheduledAt` isn't one of its doses, is more than an hour ahead or more than a week ago; 409 if stopped |

A treatment is `{ id, name, dose, times, startDate, endDate, instructions, unitsLeft, unitsPerDose, daysLeft, runningOut, stoppedAt, finished, doses, medicine }`. `doses` are today's: `{ scheduledAt, time, status, due }`. `medicine` is null, or `{ id, name, dosage, form, stock, alternativesAvailable }`.

Reminders aren't a route: while the API runs, it checks every minute (`TreatmentReminders.sendDue()`, started in `main.ts`) and saves `treatment_reminder` notifications. `treatment_refill` notifications are saved when a dose is marked.

## Prescription scan

| Method and path | Who | Body | Success |
|---|---|---|---|
| `POST /prescriptions/scan` | Logged in | Form with one file, `photo` (JPEG, PNG or WebP, 5 MB at most) | `{ medicines: [{ name, dosage, certain }] }`, empty if nothing could be read |
| `POST /prescriptions/check` | Logged in | `{ medicines: [{ name, dosage }] }`, 1 to 15 | `{ items: [{ name, dosage, matches }] }`, where each match is a medicine with its `alternatives` |

`scan` answers 400 for a file that isn't a photo, 413 for one that is too big, 429 after 5 scans in a minute, and 503 when the AI can't be reached or `ANTHROPIC_API_KEY` is missing. `check` matches a brand or a molecule, and treats "1g" and "1000 mg" as the same dosage.

## Waiting room

| Route | Who | Answer |
|---|---|---|
| `GET /patients/me/waiting-room` | Patient | `{ items }`: one item per appointment of today that is `checked_in` or `in_progress` |

An item is `{ appointmentId, startsAt, checkedInAt, doctor: { id, firstName, lastName }, yourTurn }`. With `yourTurn: false` it also has `position` (1 = next), `ahead`, `waitingTotal`, `consultationRunning` and `estimate: { minutes, perConsultation, basis }`, where `basis` is `today` (average of today's consultations) or `appointments` (booked length). Other patients are never named. 401 without login, 403 for any other role.

## Reminders

No new route: the reminders and "a time came free" notices are notifications (`GET /notifications`), with types `appointment_reminder` and `slot_freed`. `AppointmentReminders.sendDue()` runs every minute from `main.ts`, never in tests. The appointment event now also carries `from`, the status before the change.

## Documents

| Route | Who | Answer |
|---|---|---|
| `GET /documents` | Patient | `{ documents, doctors }`: their documents, newest first, each with its open `shares`; `doctors` they can share with |
| `POST /documents` | Patient | Multipart: `file` (PDF, JPEG, PNG or WebP, 5 MB), `title`, `category`, `documentDate` (optional). 201 with the document |
| `GET /documents/:id/file` | Patient (owner) | The file, `Cache-Control: private, no-store`, `X-Content-Type-Options: nosniff` |
| `PATCH /documents/:id` | Patient (owner) | `{ title?, category?, documentDate?, checkedText? }`; `checkedText` marks the AI text as checked |
| `DELETE /documents/:id` | Patient (owner) | 204 |
| `POST /documents/:id/read-text` | Patient (owner) | The AI reads the text; the document with `aiText`, `aiReadAt` and `textCheckedAt: null`. 5 a minute; 503 when the AI is not available |
| `PUT /documents/:id/shares/:doctorId` | Patient (owner) | Shares it; 403 for a doctor they have not seen |
| `DELETE /documents/:id/shares/:doctorId` | Patient (owner) | Withdraws it |
| `GET /doctors/me/documents` | Doctor | The documents shared with them now, with the patient's name |
| `GET /doctors/me/documents/:id/file` | Doctor | The file, if shared now; writes `document.opened` in the audit log |

Someone else's document, or one not shared, is always 404. A file that is not a PDF or a photo is 400, a file over 5 MB 413.

## Laboratories

| Route | Who | Answer |
|---|---|---|
| `GET /labs?cityId&q&page` | Anyone | `{ total, page, pageSize, items }`: labs with their `services` (`price` in dinars or null, `delayDays` or null) |
| `GET /labs/:id` | Anyone | One lab; 404 if unknown |
| `POST /labs` | Admin | `{ name, cityId, address, phone?, user: { firstName, lastName, email, password } }`; 201 with the lab and its first account; 409 if the email is used |
| `GET /labs/mine` | Lab | `{ labs }`: the labs the account works in |
| `GET /labs/:id/manage` | Lab (staff) | The lab, `patients` who allow it now (name, date of birth, `allowedAt`) and the last 50 results it `sent` |
| `PUT /labs/:id/services` | Lab (staff) | `{ services: [{ name, price, delayDays }] }`, the whole list (40 at most) |
| `POST /labs/:id/results` | Lab (staff) | Multipart: `file`, `patientId`, `title`, `documentDate` (optional). 201; 404 if the patient doesn't allow the lab; 409 if the patient has 50 documents |
| `GET /labs/allowed` | Patient | `{ labs }` the patient allows now |
| `PUT /labs/:id/allow` | Patient | 204; allowing twice changes nothing |
| `DELETE /labs/:id/allow` | Patient | 204; 404 if not allowed |

Another lab's routes are 404. Documents (`GET /documents`) now have `lab: { id, name } | null`. Not open to family members (`X-Patient-Id` gets 400).

## Clinics and hospitals

| Route | Who | Answer |
|---|---|---|
| `GET /clinics?cityId&q&page` | Anyone | `{ total, page, pageSize, items }`: clinics with their `departments` |
| `GET /clinics/:id` | Anyone | One clinic with `departments` and `doctors` (name, photo, specialty, `departmentId` or null); 404 if unknown |
| `POST /clinics` | Admin | `{ name, kind: "clinic" \| "hospital", cityId, address, phone?, user: { firstName, lastName, email, password } }`; 201; 409 if the email is used |
| `GET /clinics/mine` | Clinic | `{ clinics }`: the clinics the account works for |
| `GET /clinics/:id/manage` | Clinic (staff) | The clinic, with every doctor and invitation (`invitedAt`, `acceptedAt` or null, `visible`) |
| `GET /clinics/:id/totals` | Clinic (staff) | `{ from, to, departments: [{ id, name, confirmed, completed, cancelled, missed }] }`, this week in Tunis; `id` and `name` null for doctors without a department |
| `PUT /clinics/:id/profile` | Clinic (staff) | `{ address, phone, presentation }` |
| `POST /clinics/:id/departments` | Clinic (staff) | `{ name, services }`; 201; 409 if the name is used |
| `PUT`, `DELETE /clinics/:id/departments/:departmentId` | Clinic (staff) | Change it; delete it (204, its doctors stay without a department) |
| `POST /clinics/:id/doctors` | Clinic (staff) | `{ doctorId, departmentId }`: invite. 204; 404 if the doctor isn't verified and active; 409 if already in the list |
| `PUT`, `DELETE /clinics/:id/doctors/:doctorId` | Clinic (staff) | Change the department (`{ departmentId }`); remove the doctor or withdraw the invitation. 204 |
| `GET /doctors/me/clinic` | Doctor | `{ current, invitations }` |
| `POST /doctors/me/clinic/:clinicId/accept` | Doctor | 204; 404 if there is no invitation; 409 if already in a clinic |
| `DELETE /doctors/me/clinic/:clinicId` | Doctor | Refuse or leave. 204 |

Another clinic's routes are 404. `GET /doctors/:id` now has `clinic: { id, name } | null`.

## Health expenses

For the patient only. Not open to family members (`X-Patient-Id` gets 400).

| Route | Answer |
|---|---|
| `GET /expenses?year=` | One year (the current one by default): `{ year, years, totals: { paid, reimbursed, left, waiting }, items, children, documents }`. `waiting`: the amount of the expenses sent without an answer. `children` and `documents` fill the form |
| `POST /expenses` | 201 with the expense; 404 for a child or a document that isn't the patient's; 409 after 1000 expenses |
| `PUT /expenses/:id` | Replaces the whole expense; 404 if it isn't theirs |
| `DELETE /expenses/:id` | 204; 404 if it isn't theirs |

**Body:** `{ spentOn, category, amount, payee?, childId?, documentId?, reimbursement }`. Amounts in dinars (3 decimals at most), days as `YYYY-MM-DD`, none in the future. `category`: `consultation`, `medicines`, `analyses`, `imaging`, `dental` or `other`. `reimbursement` depends on its `status`: `to_send` and `not_applicable` alone; `sent` with `sentOn`; `refused` with `sentOn?`; `reimbursed` with `reimbursedOn`, `amount` and `sentOn?`.

**An expense:** `{ id, spentOn, category, payee, amount, childId, document: { id, title } | null, status, sentOn, reimbursedOn, reimbursed }`.

## Doctor calendar

All for the doctor only (401 without login, 403 for other roles), on their own data.

| Route | Who | Answer |
|---|---|---|
| `GET /doctors/me/calendar?week=YYYY-MM-DD` | Doctor | `{ weekStart, previousWeek, nextWeek, days }`: the Monday-to-Sunday week that holds `week` (today when absent). Each day: `date`, `weekday`, `dayOff` (`{ id, reason }` or null), `hours`, `appointments` (`id`, `startsAt`, `endsAt`, `status`, `patient` name, `hasNote`, `canWriteNote`) |
| `GET /doctors/me/time-off` | Doctor | Periods off from today on |
| `POST /doctors/me/time-off` | Doctor | `{ startsOn, endsOn, reason? }`. 201 with the period and `appointmentsDuring` (pending or confirmed appointments in it). 400 in the past or over a year, 409 when it overlaps another one |
| `DELETE /doctors/me/time-off/:id` | Doctor | 204; 404 for another doctor's |
| `GET /doctors/me/notes/:appointmentId` | Doctor | `{ appointment, note }` (`note` is null before the first save) |
| `PUT /doctors/me/notes/:appointmentId` | Doctor | `{ text, followUpOn?, followUpDone? }`. 409 before the patient has arrived, 400 for a follow-up before the consultation |
| `GET /doctors/me/follow-ups` | Doctor | Follow-ups not done yet, soonest first, with the note and the patient's name |
| `GET /doctors/me/patient-list` | Doctor | Their patients: `id`, name, `consultations`, `lastConsultation`, `nextAppointment`. Nothing else |

Another doctor's appointment is always 404. The free slots (`GET /doctors/:id/slots`) leave out the days off.

## Medical record

Messages are in French. Dates are `YYYY-MM-DD`.

**Patient** (`patient` role and a patient profile, else 403):

| Method and path | Answer |
|---|---|
| `GET /patients/me/record?kind=allergy` | `{ entries }`: current entries, newest first. `kind` is optional |
| `POST /patients/me/record` | 201, the new entry. Not `consultation` (403) |
| `POST /patients/me/record/:entryId/correction` | 201, the new entry. The old one is kept as `replaced` |
| `DELETE /patients/me/record/:entryId` | 204. Marks it `entered_in_error`; nothing is deleted |
| `GET /patients/me/record/shares` | `{ doctors }`: the doctors the patient consults (an appointment not cancelled), each with `sharedAt` or null |
| `POST /patients/me/record/shares` | Body `{ doctorId }`. 201. 403 if the patient doesn't consult this doctor, 409 if already shared |
| `DELETE /patients/me/record/shares/:doctorId` | 204. 404 if not shared |

**Doctor** (`doctor` role and a doctor profile, else 403). Without an open share, the patient answers 404:

| Method and path | Answer |
|---|---|
| `GET /doctors/me/patients` | The patients who share their record with this doctor: `[{ id, firstName, lastName, dateOfBirth, sharedAt }]` |
| `GET /doctors/me/patients/:patientId/record?kind=` | `{ patient, entries, toSummarize }`. `toSummarize`: this doctor's completed appointments with the patient that have no summary. Writes a `medical_record.read` audit row |
| `POST /doctors/me/patients/:patientId/record` | 201, the new entry (all four kinds) |
| `POST .../record/:entryId/correction`, `DELETE .../record/:entryId` | As for the patient |

**Body** (one of, unknown fields refused):
- `{ kind: "condition", title, occurredOn, endedOn?, details? }`
- `{ kind: "allergy", title, occurredOn, reaction?, severity?: "mild" | "moderate" | "severe", details? }`
- `{ kind: "vaccination", title, occurredOn, dose?, details? }`
- `{ kind: "consultation", appointmentId, title, details, followUpOn? }`: its date is the appointment's day.

Event dates can't be in the future; `endedOn` can't be before `occurredOn`, nor `followUpOn` before the appointment's day. A correction keeps the kind (and, for a summary, the appointment): else 400.

**Entry:** `{ id, kind, title, details, occurredOn, endedOn, reaction, severity, dose, appointmentId, followUpOn, source, author: { firstName, lastName } | null, corrected, createdAt, canChange }`. `canChange`: the person asking wrote it.

| Error | When |
|---|---|
| 400 | Invalid body, id or `kind`; a correction of another kind or appointment |
| 401 | Not logged in |
| 403 | Wrong role or no profile; correcting or removing what someone else wrote; a patient writing a summary; sharing with a doctor they don't consult |
| 404 | Unknown entry (or already replaced or removed); a patient without an open share, for a doctor |
| 409 | Already shared; a summary for an appointment that isn't completed, isn't with this doctor and patient, or already has one |

**Audit actions:** `medical_record.read`, `medical_entry.created`, `medical_entry.corrected`, `medical_entry.entered_in_error`, `record_share.granted`, `record_share.revoked`. Each is written in the same transaction as what it records. `purpose` is `care` for a doctor at work and `personal` for the patient or a family member.

## Family

All routes need the `patient` role.

| Method and path | Answer |
|---|---|
| `GET /family` | `{ people, invitations, caregivers }`: those I can act for, those who ask for my help, those who can act for me (also the ones who haven't answered) |
| `POST /family/children` | Body `{ firstName, lastName, dateOfBirth, relationship, guardianConfirmed: true }`. 201, the link. 400 from 18 years |
| `DELETE /family/children/:patientId` | 204. 409 if the profile has an appointment, a treatment or a record entry |
| `POST /family/caregivers` | Body `{ email, relationship, can: { appointments, treatments, record } }`, at least one open. 201. 404 if no active patient account has this email, 409 if already invited, 403 for yourself |
| `PATCH /family/links/:id` | Body `{ can }`. The patient only |
| `POST /family/links/:id/accept` | The person invited only |
| `DELETE /family/links/:id` | 204. Either side: withdraw, decline, remove or leave. Not for a guardian (404) |

**Link:** `{ id, patientId, kind: "guardian" | "caregiver", relationship, status: "pending" | "active", firstName, lastName, can }`. The name is the other person's. `relationship` is what the helper is to the person helped: `parent`, `child`, `spouse`, `sibling`, `other`. Someone else's link answers 404.

### Acting for a family member

Send the header `X-Patient-Id: <patientId>` (on the web: the `patientId` option of `api()`, or `usePatientApi()`). The route then works as if this patient had called it.

| Access | Routes |
|---|---|
| Appointments | `/appointments` (book, read, change, move), `GET /patients/me/appointments`, `GET /patients/me/waiting-room` |
| Treatments | `GET /treatments`, `PUT /treatments/:id/intakes`; guardian only: add, change, stop |
| Record | `GET /patients/me/record`; guardian only: add, correct, remove, see and change the shares |

| Error | When |
|---|---|
| 400 | Any other route, so it never acts on the wrong person |
| 401 | Not logged in |
| 403 | A caregiver with this access tries something only a guardian can do |
| 404 | No active link, this access is closed, unknown id, or the patient is suspended |

A new patient route that should work for family members needs `@ActsFor('appointments' | 'treatments' | 'record')`, with `'guardian'` as second argument if a caregiver can't use it.

**Audit actions:** `family_child.created`, `family_child.deleted`, `family_link.invited`, `family_link.accepted`, `family_link.changed`, `family_link.ended`, and `medical_record.read` when a family member opens a record.

## Account

| Method and path | Who | Body | Answer |
|---|---|---|---|
| `POST /auth/forgot-password` | Anyone | `{ email }` | Always 204 for a valid email. 429 after 5 calls a minute |
| `POST /auth/reset-password` | Anyone | `{ token, password }` (8 to 72 characters) | 204. 400 for a link that is used, unknown or too old. 429 after 5 calls a minute |
| `GET /dev/outbox` | The same computer, not in production | none | The last 20 messages: `[{ to, subject, text, link, sentAt }]`. Otherwise 404 |
| `POST /account/photo` | Logged in | a form with `file`, a JPEG | 201, `{ photoId }`. Saved without its metadata. 400 for another type or an incomplete file, 413 above 2 MB |
| `GET /account/photo` | Logged in | none | The photo, or 404 |
| `DELETE /account/photo` | Logged in | none | 204 |
| `GET /doctors/:id/photo` | Anyone | none | The photo of a verified, active doctor, or 404 |
| `POST /account/delete` | A patient | `{ password }` | 204, cookie cleared. 403 for a wrong password or a professional account, 409 with a child's profile or on the day at the clinic |

`photoId` is also in the user (`GET /auth/me`) and in each doctor (`GET /doctors`, `GET /doctors/:id`): null without a photo, and different for each new one, so it goes in the address of the picture.

**Audit actions:** `account.password_reset`, `account.deleted`.
