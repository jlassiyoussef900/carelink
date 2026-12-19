# Family: design

Date: 2026-12-19. Owner: Youssef. Branch: `feature/family`. Row 7 of "Final product plan" in `CLAUDE.md` (master brief 4.1, 5.1).

## Goal

A parent manages the care of a child who has no account. An adult lets a family member help, chooses exactly what that person can do, and can take it back at any time. Being family never opens medical information by itself.

## Decisions (Youssef, 2026-12-19)

- **Both parts are built:** children without an account, and adults who give access to each other.
- **One switch per area** for adults: appointments, treatments, medical record. All are off at first.
- **A child is a patient profile that can't log in,** not a separate table, so the doctor and secretary pages work unchanged.

## Words

- **Guardian:** the parent who created the child's profile. Can do everything the child could do as a patient.
- **Caregiver:** an adult's family member, limited by the three switches.

| Area | Caregiver with the switch on | Guardian |
|---|---|---|
| Appointments | See, book, move, cancel, waiting room | The same |
| Treatments | See, mark doses taken or missed | Also add, refill and stop |
| Medical record | Read | Also write, correct, remove, and share with a doctor |

## Data (one migration)

- `users.email` and `users.password_hash` can be empty, but only together (check). A child is a user without both, with the `patient` role and a patient profile.
- `family_links`: `patient_id` (who is helped), `member_id` (the user who helps), `kind` (`guardian`, `caregiver`), `relationship`, `status` (`pending`, `active`, `ended`), `can_appointments`, `can_treatments`, `can_record`, `created_at`, `accepted_at`, `ended_at`.
- Checks: at least one switch is on; a guardian has all three and is never pending.
- Partial unique indexes: one open link per patient and member; one open guardian per patient. Ended links stay as history.
- Two notification types: `family_invitation`, `family_update`.

## Rules

1. A child is under 18 on the day the profile is created. The parent confirms being the legal guardian.
2. A child's profile can be deleted only while it has no appointment, treatment or record entry (409 otherwise).
3. Only adults with a patient account invite, and only for themselves. The person invited needs an active patient account. An unknown email and an account that isn't a patient get the same answer.
4. An invitation gives nothing until it is accepted. Changing a switch or ending a link applies from the next request.
5. Either side can end a caregiver link. A guardian link can't be ended this way.
6. **Acting for someone:** the web sends the header `X-Patient-Id`. One global guard checks the link and the switch, then runs the request as that patient, with the patient role only: the helper's own doctor or secretary rights never apply.
7. Answers of that check: 404 without permission, the same as for an unknown person; 403 when a caregiver with the switch on tries something only a guardian can do; 400 on a route that doesn't support acting for someone, so it never silently acts on the wrong person.
8. Nobody acts for a suspended patient.
9. **Audit:** a child created or deleted, and an invitation, acceptance, change of switches or end, each write one `audit_logs` row in the same transaction. So does each time a family member opens a record. The row names the person who did it, never the patient they act for.
10. Entries a guardian writes in the record have the guardian as author.
11. A child's notifications appear in the guardian's list with the child's name. An adult's notifications stay their own.

## API

All routes need the `patient` role.

- `GET /family` → `{ people, invitations, caregivers }`: people I can act for, invitations I received, people who can act for me (pending ones included).
- `POST /family/children` `{ firstName, lastName, dateOfBirth, relationship, guardianConfirmed: true }` → 201. `DELETE /family/children/:patientId` → 204.
- `POST /family/caregivers` `{ email, relationship, can: { appointments, treatments, record } }` → 201.
- `PATCH /family/links/:id` `{ can }` (the patient). `POST /family/links/:id/accept` (the person invited). `DELETE /family/links/:id` (either side: withdraw, decline, remove, leave) → 204.
- `GET /notifications`: each item gets `person` (the child's `patientId` and name), or `null`.

## Web (French, look of `doctor-theme.ts`)

- `/patient/family` "Ma famille": my children and the people I help, invitations to answer, who can help me with their switches. Linked from the header and `/account`.
- "Pour qui ?" on appointments, waiting room, treatments and record, when the user can act for someone in that area. The choice is in the address (`?pour=<patientId>`), so a reload keeps it, and the page says "Vous agissez pour Lina Trabelsi".
- The booking box asks "Pour qui ?" too.
- Changing the person reloads the page content from zero: one person's data never stays on screen under another's name.
- Loading, empty, success and error states; changes announced to screen readers; no sideways scrolling at 320 px.

## Tests

- Unit: the age limit and the body schemas.
- e2e: each switch on and off; pending and ended links; a stranger; caregiver limits (403); a helper who is also a doctor gets no doctor rights; a route without support (400); a child can't log in; a child's booking, notifications and doctor view; the record's audit row and author; who can change or end a link.

## Demo data

Sami has a daughter, Lina (8 years old). Ines (a demo patient) lets Sami manage appointments and treatments, but not the medical record.

## Not in this feature

Documents for a family member, two parents for one child, inviting a caregiver for a child, and handing the profile over at 18. Until that exists, the guardian keeps access after the 18th birthday.
