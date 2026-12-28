# Clinics and hospitals (row 13, brief 4.4 and 5.4)

Youssef, 2026-12-23. Approved by Youssef the same day; Oumayma reviews it with the pull request.

## Goal

A clinic or a hospital has a public page with its departments and doctors, and an account that keeps it up to date. Belonging to a clinic gives the clinic **no access to appointments or patients**: it sees totals only. Doctors still choose their own secretaries.

## Who does what

| Who | What | Page |
|---|---|---|
| Admin | Creates a clinic or a hospital with its first account (role `clinic`) | `/admin/clinics` |
| Clinic | Edits its profile, manages its departments, invites doctors, puts them in a department, removes them, sees its totals | `/clinic` |
| Doctor | Accepts or refuses an invitation, leaves the clinic | `/doctor/clinic` |
| Visitor | Finds clinics by city and name, sees departments and doctors, opens a doctor to book as today | `/clinics`, `/clinics/[id]` |

The public page of a doctor says "Exerce à …" with a link to their clinic.

## Rules

1. **The doctor decides.** A doctor belongs to a clinic only after accepting. They can leave at any time, without the clinic's agreement.
2. The clinic can invite only a verified doctor with an active account. The page finds them with the public doctor search, so nothing private is shown. Any other id gets a 404.
3. **One clinic at a time.** Working hours have no place attached, so with two clinics a patient would not know where to go. A doctor may have several invitations waiting, but only one accepted membership. The database enforces it, and a second acceptance gets a 409.
4. Refusing, withdrawing an invitation, removing a doctor and leaving all delete the membership row. The audit log keeps the trace, and the clinic may invite again.
5. The public pages show only accepted doctors who are verified and active **now**.
6. A department has a name and an optional short text about its services. Deleting one keeps its doctors, who are then "Sans service".
7. A clinic account manages only its own clinic; any other gets a 404.
8. Joining changes nothing else: hours, address, secretaries, booking and shared records stay the doctor's.

## Totals

For the current week (Monday to Sunday, Tunis time), per department: confirmed, completed, cancelled and missed appointments.

- Only the doctors who belong to the clinic now, and only appointments that start after they joined.
- "Confirmed" includes patients who have arrived or are in consultation. Requests still waiting and moved appointments are not counted.
- No patient, time, reason or doctor is named. A department with one doctor shows that doctor's own totals, so **the invitation says it before they accept**.

## Data

One migration, additions only.

- `clinics`: name, kind (`clinic` or `hospital`), city, address, phone, short presentation.
- `clinic_staff`: clinic, user.
- `clinic_departments`: clinic, name, services text. A name is unique in its clinic, whatever the capitals.
- `clinic_doctors`: clinic, doctor, department (or none), `invited_at`, `accepted_at` (null while waiting). One row per clinic and doctor. A partial unique index on the doctor where `accepted_at` is set enforces rule 3.
- Role `clinic`. Notification types `clinic_invitation` (to the doctor) and `clinic_update` (to the clinic: accepted, refused, left; to the doctor: removed).

## API

| Route | Who | What |
|---|---|---|
| `GET /clinics`, `GET /clinics/:id` | Everyone | Search; one clinic with departments and doctors |
| `POST /clinics` | Admin | Clinic and its first account |
| `GET /clinics/mine` | Clinic | The clinics of this account |
| `GET /clinics/:id/manage` | Its staff | Profile, departments, doctors and invitations |
| `GET /clinics/:id/totals` | Its staff | Totals of the week |
| `PUT /clinics/:id/profile` | Its staff | Address, phone, presentation (the name and the kind stay the admin's) |
| `POST /clinics/:id/departments`, `PUT` and `DELETE /clinics/:id/departments/:departmentId` | Its staff | Departments |
| `POST /clinics/:id/doctors` | Its staff | Invite |
| `PUT` and `DELETE /clinics/:id/doctors/:doctorId` | Its staff | Change the department; remove or withdraw the invitation |
| `GET /doctors/me/clinic` | Doctor | Current clinic and invitations |
| `POST /doctors/me/clinic/:clinicId/accept` | Doctor | Accept |
| `DELETE /doctors/me/clinic/:clinicId` | Doctor | Refuse or leave |

`GET /doctors/:id` also returns `clinic` (`id` and `name`, or null). Messages are in French. Every change writes one `audit_logs` row in the same transaction; the admin history gets the sentences, and the statistics count the clinics.

## Two actions at the same moment

- A doctor accepts two clinics: the unique index lets one pass, the other gets a 409.
- The clinic withdraws an invitation while the doctor accepts: accepting updates the waiting row; if it is gone, 404.

## Demo data

"Clinique Démo Les Jasmins" (invented), account `clinique@carelink.test`, three departments, Dr Amira as an accepted member and Dr Karim with an invitation waiting. The seed restores this state each time. The existing demo steps don't change.

## Tests

- API: roles and ownership on each route; only verified and active doctors can be invited or shown; accept, refuse, leave, remove; one clinic at a time; a department of another clinic is refused; the totals (each status, the week's limits, before joining, no name in the answer); audit rows and notifications.
- Two real connections: one doctor accepts two clinics at once, giving one success and one 409.
- Browser: each page as visitor, clinic, doctor and admin, with loading, empty and error states, axe, the keyboard, and 1280, 390 and 320 px.

## Not built

Several addresses for one clinic, a doctor in several clinics, hours per clinic, the clinic managing calendars or secretaries, sign-up by the clinic itself, several accounts added from the page, and a clinic filter in the doctor search.
