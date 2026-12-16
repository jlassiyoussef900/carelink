# Design: `feature/auth` (register, login, JWT, roles)

Owner: Youssef. Status: design agreed 2026-12-16, not built yet.
Depends on: `feature/database-schema` (merged): `User`, `UserRole`, `Role` enum, `PatientProfile`.

## Decisions

| Question | Decision | Why |
|---|---|---|
| Where the browser keeps the token | **httpOnly cookie** set by the API. The API also accepts `Authorization: Bearer` (for the optional mobile app) | JavaScript can't read the cookie, so an XSS bug can't steal it |
| Who can register | **Patients and doctors.** Admin and secretary accounts come from the seed or the admin pages | Doctor profile details (specialty, city, licence) belong to Oumayma's `feature/doctor-profiles` |
| Token lifetime | **One JWT, 24 hours.** Logout clears the cookie. The user is reloaded from the database on every request | Simple. A suspension or role change takes effect at once. Access + refresh tokens go under "Ideas for later" |

## API (`apps/api/src/auth/`)

| File | Job |
|---|---|
| `auth.module.ts` | Imports `PrismaModule` and `JwtModule` (secret `JWT_SECRET`, expiry 24h) |
| `auth.controller.ts` | The four endpoints below |
| `auth.service.ts` | Register, check password, issue token, map a user to the public shape (never `passwordHash`) |
| `password.service.ts` | Wraps `argon2` (argon2id hash and verify), replaceable in tests |
| `jwt-auth.guard.ts` | Takes the token from cookie `carelink_token` or the Bearer header, verifies it, reloads the user. 401 if missing, invalid, expired, unknown user or `status = suspended` |
| `roles.guard.ts`, `roles.decorator.ts` | `@Roles('doctor', ...)`: 403 if the user has none of them |
| `current-user.decorator.ts` | `@CurrentUser()` gives a controller the logged-in user |
| `dto/register.dto.ts`, `dto/login.dto.ts` | `class-validator` rules, checked by a global `ValidationPipe` (whitelist, forbid unknown fields) |

### Endpoints

| Method | Path | Body | Success | Errors |
|---|---|---|---|---|
| POST | `/api/auth/register` | `email`, `password` (8 to 72 characters), `firstName`, `lastName`, `phone?`, `role` (`patient` or `doctor`) | 201, sets cookie, returns user | 400 invalid fields, 409 email already registered |
| POST | `/api/auth/login` | `email`, `password` | 200, sets cookie, returns user | 400 invalid fields, 401 "Invalid email or password", 429 too many attempts |
| POST | `/api/auth/logout` | none | 204, clears cookie | none |
| GET | `/api/auth/me` | none | 200, returns user | 401 not logged in |

Returned user: `{ id, email, firstName, lastName, phone, roles, hasDoctorProfile }`.

### Rules

- Email is trimmed and lowercased before every save and lookup (the database rejects uppercase).
- Patient registration creates `User`, the `patient` role and an empty `PatientProfile` in one transaction.
- Doctor registration creates `User` and the `doctor` role only. `feature/doctor-profiles` adds the profile, which starts as `pending`.
- A wrong email and a wrong password give the same 401 message, so the API doesn't reveal which emails have accounts.
- A suspended account can't log in (401, same message).
- The JWT contains only `sub` (the user id). Roles always come from the database.
- Cookie: `httpOnly`, `SameSite=Lax`, `Secure` in production, `Path=/`, max age 24h.
- CORS: `origin = WEB_ORIGIN`, `credentials: true`.
- Login is rate limited with `@nestjs/throttler`: 5 attempts per minute per IP.
- Ownership checks (for example "only the patient who booked can cancel") stay in each feature; this feature provides the user and roles they need.

## Web (`apps/web`)

| File | Job |
|---|---|
| `src/lib/api.ts` | `apiFetch()`: adds `NEXT_PUBLIC_API_URL`, always `credentials: 'include'`, turns API errors into a readable message |
| `src/lib/auth-context.tsx` | Client `AuthProvider`: calls `/auth/me` on load. `useAuth()` gives `{ user, loading, login, register, logout }` |
| `src/components/require-auth.tsx` | Protects a page: loading state, sends visitors to `/login?next=...`, optional role check |
| `src/app/login/page.tsx` | Email and password form |
| `src/app/register/page.tsx` | Patient or doctor choice, first name, last name, email, phone (optional), password and confirmation |
| `src/app/account/page.tsx` | Protected. Shows name and roles, a logout button, and for a doctor without a profile "Complete your doctor profile (coming soon)" |
| `src/app/layout.tsx` | Wraps the app in `AuthProvider`. Header with "Log in / Sign up" or the user's name and "Log out" |

### Behaviour

- Forms show a loading state ("Signing in..."), field errors before sending (password too short, passwords differ), the API's error message, and redirect on success.
- After login: go to `?next=` if it is an internal path (starts with `/`, not `//`), otherwise `/account`. After registering: `/account`.
- A logged-in user who opens `/login` or `/register` is sent to `/account`.
- Tailwind, a centred card, labelled inputs, usable on a phone. English text for now.
- Pages are protected on the client only, for comfort. The API is the real gatekeeper.

## Configuration

- Root `.env.local`: `JWT_SECRET` (long random string), `WEB_ORIGIN`, `PORT`. Already listed in `.env.example`.
- `apps/web/.env.local`: `NEXT_PUBLIC_API_URL=http://localhost:4000/api`.
- The API refuses to start if `JWT_SECRET` is missing.

## Tests

- Unit: `JwtAuthGuard` (no token, bad token, expired, suspended user, cookie and Bearer both work), `RolesGuard` (allowed, refused, no `@Roles` means any logged-in user).
- Unit: `AuthService` (email lowercased, duplicate email gives 409, wrong password and unknown email give the same 401, patient gets a `PatientProfile`, doctor does not, `passwordHash` never returned).
- E2E against Neon: register, then `me`, logout, `me` gives 401, login again. The test user is deleted afterwards.
- Manual: register and log in through the web pages, and log in with a demo account (`sami@carelink.test`, `CareLink123!`).

## Documentation and handoff (same PR)

- `documentation/09-api-specification.md`: the four endpoints.
- `documentation/10-security-and-privacy.md`: argon2id, httpOnly cookie, rate limiting, roles reloaded per request.
- `documentation/13-decision-log.md`: the three decisions above.
- `CLAUDE.md`: status, NEXT TASKS, session log. Under "Blockers / requests", for Oumayma: doctor profile completion is hers, use `hasDoctorProfile`, protect routes with `@UseGuards(JwtAuthGuard, RolesGuard)` and `@Roles('doctor')`. Under "Ideas for later": access + refresh tokens, French and Arabic UI.

## Not in this feature

Password reset, email verification, refresh tokens, MFA, admin user management (`feature/admin`), doctor profile completion (`feature/doctor-profiles`).
