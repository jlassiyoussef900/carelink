# System architecture

CareLink is a web app, an API and a database. This page describes what is built today. Update it when a new module is merged.

## Overview

```mermaid
flowchart LR
    user([Patient, doctor or secretary]) --> browser[Browser]
    browser -->|pages| web["Web app<br/>Next.js, port 3000"]
    browser -->|"JSON + login cookie"| api["API<br/>NestJS, port 4000"]
    web -->|public doctor page| api
    api -->|Prisma| db[("PostgreSQL<br/>on Neon")]
```

| Part | Technology | Job |
|---|---|---|
| Web app (`apps/web`) | Next.js 16, React 19, Tailwind 4 | Shows the pages. Contains no business rules that the API doesn't check too |
| API (`apps/api`) | NestJS 12, TypeScript | Login, permissions and all the rules |
| Database | PostgreSQL 18 on Neon, through Prisma 7 | Stores the data and refuses impossible data, such as double-booking |

The web app never talks to the database. Everything goes through the API, so a mobile app could use the same API later.

Most pages call the API from the browser, because they need the login cookie. The public doctor page is loaded on the server, so it arrives with its content.

## Inside the API

The API is a **modular monolith**: one program, split into modules by subject.

```mermaid
flowchart TD
    subgraph features[Features]
        auth[auth]
        reference[reference-data]
        doctors[doctors]
        availability[availability]
        appointments[appointments]
        notifications[notifications]
        secretaries[secretaries]
        admin[admin]
        medicines[medicines]
        pharmacies[pharmacies]
        treatments[treatments]
        prescriptions[prescriptions]
        waitingroom[waiting-room]
        reminders[reminders]
        documents[documents]
        calendar[doctor-calendar]
        record[medical-record]
        family[family]
        account[account]
    end
    documents -->|file| claude
    appointments -.->|event| reminders
    appointments -.->|event| waitingroom
    pharmacies -->|passwords| auth
    appointments -->|guards| auth
    notifications -->|guards| auth
    admin -->|passwords| auth
    appointments -->|free slots| availability
    appointments -.->|event| notifications
    auth -->|acting for someone| family
    features --> prisma[prisma]
    prisma --> db[(PostgreSQL)]
    prescriptions -->|guards| auth
    prescriptions --> medicines
    prescriptions -->|photo| claude([Anthropic API])
```

| Module | Job |
|---|---|
| `auth` | Accounts, login, logout, guards |
| `reference-data` | Lists of specialties and cities |
| `doctors` | Doctor search, and doctor profiles, public and private |
| `availability` | Weekly schedule and free slots |
| `appointments` | Booking, appointment statuses, and the day, requests and waiting list for doctors and secretaries |
| `notifications` | Saves a notification when an appointment changes, and lists them |
| `secretaries` | Which secretary works for which doctor |
| `admin` | Doctor verification, users, secretary accounts, specialties and cities, with an audit row for each change |
| `medicines` | Medicine search, stock and other brands |
| `pharmacies` | Pharmacy search, opening hours and duties, each pharmacy's stock, and pharmacist accounts created by the admin |
| `clinics` | Clinics and hospitals: public pages, departments, doctors who accepted an invitation, totals of the week; accounts created by the admin |
| `stock-alerts` | "Me prévenir quand il revient": a patient's waiting alerts; `pharmacies` sends the notices when a pharmacy saves the medicine as available or low |
| `treatments` | A patient's treatments, doses taken or missed, "running out" notices, and the reminders checked every minute |
| `documents` | A patient's files (kept in the database), sharing one with a doctor, and reading its text with AI on request |
| `doctor-calendar` | The doctor's week, days off (the free slots of `availability` leave them out), private consultation notes with follow-ups, and the patient list with the minimum information |
| `reminders` | Appointment reminders, checked every minute from `main.ts` like the treatment reminders, and the "a time came free" notices (listens to the appointment events) |
| `waiting-room` | A patient's place in today's waiting room and the estimated wait; tells the next patient and the patient whose turn it is (listens to the appointment events) |
| `prescriptions` | Reads a photo of a prescription with AI, and looks up the checked list |
| `medical-record` | The patient's record, the doctors it is shared with, and consultation summaries, with an audit row for each read by a doctor and each change |
| `account` | Forgotten password, photos, deleting an account, and the development page that shows messages instead of sending emails |
| `family` | Children without an account, invitations and accesses, and the guard that lets a family member act for a patient |
| `prisma` | The one connection to the database |

### Layers

Each feature follows the same path:

| Layer | Job | Example |
|---|---|---|
| Controller | Receives the request, checks its shape, answers | `appointments.controller.ts` |
| Service | Applies the rules, reads and writes data | `appointments.service.ts` |
| Pure functions | Rules that need no database, so they are easy to test | `transitions.ts`, `free-slots.ts` |
| Prisma | Turns calls into SQL | `prisma.service.ts` |

Simple lists (`reference-data`) have no rules, so their controller reads the database directly.

## What happens to a request

A doctor confirms an appointment:

```mermaid
sequenceDiagram
    actor Doctor
    participant Web as Web page
    participant Guards
    participant Controller
    participant Service
    participant DB as PostgreSQL
    Doctor->>Web: click "Confirmer"
    Web->>Guards: PATCH /appointments/:id/status + cookie
    Guards->>DB: load the user of the token
    Note over Guards: not logged in: 401<br/>wrong role: 403
    Guards->>Controller: request with the user
    Note over Controller: invalid body: 400
    Controller->>Service: changeStatus()
    Service->>DB: read the appointment
    Note over Service: not theirs: 404<br/>step not allowed: 409
    Service->>DB: save the new status, close the other requests for that time
    Note over DB: overlaps another one: 409
    Service-->>Web: updated appointment
    Web-->>Doctor: new status and buttons
```

## Where a rule is checked

Important rules are checked more than once, each time for a different reason.

| Place | Why | Example |
|---|---|---|
| Web page | Quick, clear message | "La fin doit être après le début" |
| API | The real protection: a page can be bypassed | Only the appointment's doctor or their secretary can confirm it |
| Database | Still true if two requests arrive together, or if the API has a bug | No two accepted appointments at the same time |

## Time

Dates are stored in UTC and always shown in Tunis time (UTC+1 all year), wherever the visitor is.

## Configuration and secrets

Settings such as the database address and the login key are in `.env.local`, which is never committed. `.env.example` lists their names without values. The API refuses to start without a login key of at least 32 characters.

## Running it

For now the web app and the API run on the developer's computer, and both developers share one Neon database. CareLink isn't deployed. Before it is, it needs HTTPS, and the web app and the API must share a parent domain, because browsers don't send the login cookie to another site.

## Limits we accept

- **One API process.** Events and the login limit are kept in its memory, so running several copies would need a shared store.
- **One shared database** for development and the demo. It only contains fake data.

## Related pages

[Database](06-database-design.md) · [Design patterns](08-design-patterns.md) · [API](09-api-specification.md) · [Security](10-security-and-privacy.md) · [Decisions](13-decision-log.md)
