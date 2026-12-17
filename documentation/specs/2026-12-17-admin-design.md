# Admin: design

Date: 2026-12-17. Owner: Youssef. Branch: `feature/admin`.

## Goal

The MVP says: "Admin: verify doctors, manage users, specialties and cities." Today a new doctor stays `pending` forever, so nobody can find or book them, and nobody can create a secretary account. This feature gives the admin one page for that.

No migration: the `admin` role, `users.status`, `doctor_profiles.verification_status`, the notification types `doctor_verified` / `doctor_rejected` and `audit_logs` already exist.

## API (module `admin`)

Every route uses `@CurrentUser('admin')` (401 without login, 403 for any other role) and Zod. Every change writes one `audit_logs` row in the same transaction.

| Route | Answer |
|---|---|
| `GET /admin/doctors?status=pending\|verified\|rejected` | Doctors with that status (default `pending`), oldest first: name, email, account status, specialty, city, licence number, sign-up date |
| `PATCH /admin/doctors/:id/verification` `{ status: "verified" \| "rejected" }` | The doctor. Notification to the doctor when the status changes. 404 for an unknown id |
| `GET /admin/users?q=&role=&page=` | `{ items, total, page, pageSize }`, 20 per page, newest first. `q`: every word in the first name, last name or email |
| `PATCH /admin/users/:id/status` `{ status: "active" \| "suspended" }` | The user. 403 when the admin suspends themselves. 404 for an unknown id |
| `POST /admin/secretaries` `{ firstName, lastName, email, password }` | 201 with the new account. Same password rule as sign-up (8 to 72). 409 if the email is taken |
| `POST /admin/specialties` `{ name, nameAr? }` | 201. 409 for a duplicate name |
| `POST /admin/cities` `{ name, governorate, nameAr? }` | 201. 409 for a duplicate (name, governorate) |

Audit actions: `doctor.verified`, `doctor.rejected`, `user.suspended`, `user.reactivated`, `secretary.created`, `specialty.created`, `city.created`.

### Rules

- Setting the status a doctor or user already has changes nothing: no notification, no audit row.
- A suspended user can't log in, and their open session stops at the next request (already true). A suspended or unverified doctor is hidden from search and can't be booked (already true).
- **Suspending doesn't touch appointments.** A doctor's existing appointments stay as they are. Cancelling them automatically would send many messages; it's a known limit.
- An admin can't suspend themselves, so there is always one admin left who can undo a mistake. Other admins can be suspended.
- Verification can be withdrawn later (`verified` → `rejected`) and given again.

## Web: `/admin`

French, the look of `doctor-theme.ts`, `RequireAuth roles={['admin']}`. Four sections:

1. **Médecins**: a filter (à vérifier / vérifiés / refusés) and, per doctor, "Vérifier" or "Refuser".
2. **Utilisateurs**: search by name or email, a role filter, paging, "Suspendre" / "Réactiver" (with a confirmation for suspend).
3. **Créer un compte secrétaire**: the form; on success, the email to give with the password.
4. **Spécialités et villes**: two small add forms.

Each section has loading, empty, error and success states; success and error messages are announced (`role="status"` / `role="alert"`). Links: "Administration" in the header and on `/account`, for admins only.

## Tests (e2e)

- Access: 401 without login, 403 for patient, doctor and secretary, on every route.
- Validation: unknown parameter, bad status, short password, bad id.
- Verifying a doctor makes them appear in `GET /doctors`, notifies them once, writes one audit row; the same status twice does nothing.
- Suspending a user stops their login; an admin can't suspend themselves; reactivating restores it.
- A new secretary can log in, and a doctor can link them; a taken email is a 409.
- Duplicate specialty and city are 409.

## Not in this feature

Renaming or deleting specialties and cities, cancelling a suspended doctor's appointments, reading the audit log on a page, the notifications link in the header (day 7).
