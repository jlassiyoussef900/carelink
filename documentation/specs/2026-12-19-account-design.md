# Account: design

Date: 2026-12-19. Owner: Youssef. Branch: `feature/account`. Row 10 of "Final product plan" in `CLAUDE.md` (master brief 5.1). Built on `feature/family`, which allows a user without an email.

## Goal

Anyone can get back into their account after forgetting the password, and add a photo. A patient can delete their account.

## Decisions (Youssef, 2026-12-19)

- **Deleting removes the identity and keeps the history:** past appointments stay under "Compte supprimé". Documents, treatments and what the patient wrote in their record are deleted.
- **No real email is sent.** Messages appear on a development page.

## Forgotten password

1. `POST /auth/forgot-password` `{ email }` always answers 204, whether the account exists or not. An active account gets a message with a link, at most 5 an hour.
2. The link works once, for 30 minutes. The token is 32 random bytes; the database keeps only its SHA-256. The link carries it after `#`, which browsers never send to a server.
3. `POST /auth/reset-password` `{ token, password }`: 204, or 400 for a link that is used, unknown or too old. It ends every open session and every other link of the account, and writes an audit row.
4. Both routes allow 5 calls a minute per address.
5. **Dev outbox:** the API keeps the last 20 messages in memory, never in the shared database. `GET /dev/outbox` answers only outside production and only to the same computer; otherwise 404.

## Profile photo

- `POST /account/photo` (file), `GET /account/photo`, `DELETE /account/photo`, for any logged-in user. JPEG, PNG or WebP from the first bytes, 2 MB at most.
- The web page crops the photo to a 512-pixel square before sending it. That also removes the place and date a phone writes in a photo.
- A doctor's photo is public at `GET /doctors/:id/photo`, only while the doctor is public (verified and active). Everyone else's photo is seen only by its owner.

## Deleting an account

`POST /account/delete` `{ password }`. 204, and the login cookie is cleared. All in one transaction:

- Waiting and confirmed appointments that haven't ended are cancelled. The clinic is told as for any cancellation, and a freed time is offered to others.
- Deleted: documents, treatments, record entries written by the patient, notifications, photo, reset links, and the invitations that show their name.
- Closed: shares with doctors, family links in both directions.
- Erased: name (becomes "Compte supprimé"), email, phone, password, date of birth, city. The status becomes `deleted`.
- Kept: appointments, the consultation summaries and entries doctors wrote, doctors' private notes, and the audit log.

Refused: wrong password (403); a professional account (403), because closing a doctor affects their patients, so the admin does it; a child profile still managed (409), so no child is left without a guardian; a patient who has arrived at the clinic today (409).

## Data (one migration)

`photos`; `users.photo_id`; `password_resets` (token hash, user, expiry); `users.sessions_valid_from`; user status `deleted`.

## Not in this feature

Real emails, changing the email address, deleting a professional account, and handing a child's profile to someone else. Until that exists, a parent whose child's profile already has data can't delete their own account.
