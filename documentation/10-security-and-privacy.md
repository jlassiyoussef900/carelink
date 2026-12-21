# Security and privacy

## Authentication

- **Passwords** are hashed with argon2id (`argon2` package, default cost). The hash never leaves the API.
- **Login is slow on purpose.** Checking a password takes about 0.15 to 0.35 s, so a stolen hash is expensive to crack. With the trip to the Neon database (Frankfurt), a login takes about 0.25 s, and up to 1 s right after the database wakes from sleep. We keep this cost (decision 2026-12-16).
- **Sessions**: a JWT signed with `JWT_SECRET` (at least 32 characters, or the API refuses to start), valid 24 hours, holding only the user id.
- **Cookie**: `httpOnly` (JavaScript can't read it, so an XSS bug can't steal it), `SameSite=Lax` (not sent by other sites' forms), `Secure` in production.
- **Roles are read from the database on every request**, not from the token, so suspending an account or removing a role takes effect at once.
- **No account enumeration**: a wrong email and a wrong password give the same message, and an unknown email still runs a password check, so both take about the same time.
- **Brute force**: login is limited to 5 attempts per minute per IP (`@nestjs/throttler`).
- **Limits per address**: 5 logins, 10 sign-ups and 5 family invitations a minute. Inviting by email still says whether a patient account exists (the pending list then shows the name), so the limit only slows someone who tries many addresses. Hiding it needs invitations stored by email, for later.
- **Validation**: every body is validated; unknown fields are refused (400). Nobody can register as admin or secretary.
- **Authorization**: a global `SessionGuard` identifies the caller but never opens or closes a route by itself. Each protected route checks the role (`@CurrentUser('doctor')`, or `JwtAuthGuard` + `RolesGuard`), and each feature's service checks that the record belongs to the caller.
- **Known limits (MVP)**: logout clears the cookie, but a copied token stays valid until it expires. No email verification yet. See "Ideas for later" in CLAUDE.md.

## Privacy

- **Medical records follow the brief (8.2, 9.2, 9.3).** A doctor role alone gives no access: the patient must share the record with that doctor, and can withdraw it at any time. Without an open share a doctor gets 404, the same as for a patient who doesn't exist. Secretaries and admins have no route to records at all.
- Every read of a record by a doctor, and every change or share, writes an audit row in the same transaction: no access without its row.
- Medical entries are never overwritten or deleted by the app: corrections and removals are traceable.
- A share is checked and held (`FOR SHARE` on its row) during each doctor action, so a withdrawal waits until that action ends and the next one is refused.

- Only fake data in the database and in git. No `.env` or `.env.local` files in git.
- Treatments are health data: only their patient, and the family members they allow, can read or change them (see Family). The service looks a treatment up by its id **and** the logged-in patient, so another patient gets 404, and doctors, secretaries and admins have no route to them.
- The API never returns password hashes. The user shape is built in one place (`auth/auth-user.ts`).

## Pharmacies

- A pharmacist can only change the pharmacies listed for them in `pharmacy_staff`; the check is in the service, on every route. Another pharmacy answers 404, so nobody learns which pharmacies exist through these routes.
- Nobody can sign up as a pharmacist: only the admin creates these accounts, and each creation is in the audit log.
- Pharmacy data says nothing about patients: nothing records who looked for which medicine or pharmacy.

## Stock alerts

- A medicine can reveal an illness, so only the patient sees what they wait for: no route lists the people waiting, the pharmacist who saves the stock learns nothing, and the admin's history and statistics don't count alerts.
- The routes take the patient from the login, never from the request, and are not open to family members.
- The notice names only the medicine, the pharmacy and its city; it never advises a medicine, a brand or a dose. Deleting the account deletes the alerts.

## Waiting room

- A patient only sees their own place. Other patients in the waiting room are counted, never named.
- The estimate is always shown as one, with how it was calculated, because the doctor can take patients in another order.

## Reminders and freed times

- A "time came free" notice never says who cancelled or moved; it only gives the doctor and the time.
- Only patients who already have an appointment with that doctor are told, at most 10 for one time.

## Documents

- A document is seen only by its patient and the doctors they share it with, while the share lasts. Ownership is checked in the service on every route; anyone else gets 404.
- Every opening by a doctor is written in the audit log.
- The type comes from the file's first bytes; files are sent with `nosniff` and are never cached.
- The AI reads a document only when the patient asks, and the page says the file is sent to an AI service. Its text is marked as AI text until the patient checks it. Nothing is logged about the content when the reading fails.

## Health expenses

- What someone pays for says a lot about their health, so only the patient sees it. There is no route for a doctor, an admin or a family member.
- The child and the invoice on an expense are checked: they must be the patient's own.
- Nothing is sent to an insurer. The page says it.

## Family

- Being family opens nothing by itself. An adult chooses each area (appointments, treatments, record), all closed at first, and the other person must accept. Closing an area or removing someone applies from the next request, because the link is read from the database each time.
- One guard checks it for every route. It answers 404 without permission, as for a person who doesn't exist. A route that isn't marked for family members refuses the header (400).
- While acting for someone, the request has the patient role only. A helper who is also a doctor or an admin gets none of those rights.
- A child's account has no email and no password, and the database refuses one without the other, so nobody can log in as a child.
- The audit log names the person who acted, not the patient. A family member opening a record is written like a doctor opening it.
- **Admins read the audit log without patients.** `GET /admin/history` sends no id of a record, document or account, and names only professionals at work: a patient's name next to a doctor's would say who consults whom. The full rows stay in the database.
- Inviting says whether an active patient account has that email. The answer is the same for an unknown email and for another kind of account.
- **Known limits:** the confirmation of being the legal guardian isn't checked against a document. The guardian keeps access after the child turns 18. One guardian per child.

## Account

- **Forgotten password.** The answer is the same for an unknown email, and one query does the work in both cases, so the time says nothing either. The token is 32 random bytes; the database keeps its SHA-256. It works once, for 30 minutes, at most 5 links an hour, 5 calls a minute per address. In the link it comes after `#`, so it reaches no server log.
- A new password ends every open session: a token older than `sessions_valid_from` is refused.
- **Dev outbox.** Its links open accounts, so it stays in the API's memory, never in the shared database, answers only to the same computer, and is closed when `NODE_ENV` is `production`.
- **Photos.** The API accepts only a complete JPEG and saves it without its metadata (the place, the date, the phone) and without anything added after the picture (`account/clean-jpeg.ts`). So this doesn't depend on our page, which also draws the photo again as a small square. Files are sent with `nosniff`.
- **Deleting** asks for the password again. Identity goes, history stays (decision 2026-12-19). What a doctor wrote in free text can still contain the name. A doctor's private notes on the patient's consultations (`consultation_notes`, doctor calendar) stay too: they are the doctor's working notes, like what doctors wrote in the record.
- **Known limits:** professional accounts are closed by the administration (suspension). A parent whose child's profile already has appointments, treatments or a record can't delete their account, because the profile can't be handed to someone else yet. A booking sent in the same instant as the deletion can leave one request, which the doctor can refuse.
