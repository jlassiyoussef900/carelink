# Security and privacy

## Authentication

- **Passwords** are hashed with argon2id (`argon2` package, default cost). The hash never leaves the API.
- **Login is slow on purpose.** Checking a password takes about 0.15 to 0.35 s, so a stolen hash is expensive to crack. With the trip to the Neon database (Frankfurt), a login takes about 0.25 s, and up to 1 s right after the database wakes from sleep. We keep this cost (decision 2026-12-16).
- **Sessions**: a JWT signed with `JWT_SECRET` (at least 32 characters, or the API refuses to start), valid 24 hours, holding only the user id.
- **Cookie**: `httpOnly` (JavaScript can't read it, so an XSS bug can't steal it), `SameSite=Lax` (not sent by other sites' forms), `Secure` in production.
- **Roles are read from the database on every request**, not from the token, so suspending an account or removing a role takes effect at once.
- **No account enumeration**: a wrong email and a wrong password give the same message, and an unknown email still runs a password check, so both take about the same time.
- **Brute force**: login is limited to 5 attempts per minute per IP (`@nestjs/throttler`).
- **Validation**: every body is validated; unknown fields are refused (400). Nobody can register as admin or secretary.
- **Authorization**: a global `SessionGuard` identifies the caller but never opens or closes a route by itself. Each protected route checks the role (`@CurrentUser('doctor')`, or `JwtAuthGuard` + `RolesGuard`), and each feature's service checks that the record belongs to the caller.
- **Known limits (MVP)**: logout clears the cookie, but a copied token stays valid until it expires. No password reset or email verification yet. See "Ideas for later" in CLAUDE.md.

## Privacy

- **Medical records follow the brief (8.2, 9.2, 9.3).** A doctor role alone gives no access: the patient must share the record with that doctor, and can withdraw it at any time. Without an open share a doctor gets 404, the same as for a patient who doesn't exist. Secretaries and admins have no route to records at all.
- Every read of a record by a doctor, and every change or share, writes an audit row in the same transaction: no access without its row.
- Medical entries are never overwritten or deleted by the app: corrections and removals are traceable.
- A share is checked and held (`FOR SHARE` on its row) during each doctor action, so a withdrawal waits until that action ends and the next one is refused.

- Only fake data in the database and in git. No `.env` or `.env.local` files in git.
- The API never returns password hashes. The user shape is built in one place (`auth/auth-user.ts`).
