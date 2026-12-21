<p align="center">
  <img src="apps/web/src/app/icon.svg" width="72" alt="CareLink logo">
</p>

# CareLink

A Tunisia-first healthcare appointment platform that connects patients with verified doctors, and gives doctors and secretaries the tools to manage appointments, check-in and waiting lists.

University project by **Youssef Jlassi** ([@jlassiyoussef900](https://github.com/jlassiyoussef900)), **Oumayma Ben Taher** ([@oumaymabentaher](https://github.com/oumaymabentaher)) and **Mohamed Khalil Saddem** ([@khalilsaddem4-hash](https://github.com/khalilsaddem4-hash)).

![Home page: search for a doctor or a medicine](documentation/images/home.png)

The app is in French, because it is made for Tunisia. The code and the documentation are in English.

> All data in this project is fictitious. CareLink is a student project, not a certified medical system.

## What it does

| Who | What they can do |
|---|---|
| **Patient** | Find a verified doctor by specialty, city, language and next free time. Book, move or cancel. Follow the waiting room live. Keep treatments, documents, expenses and a medical record, and choose which doctors see them. Act for a child or a relative |
| **Doctor** | Set working hours and days off, answer requests, run the day, write consultation summaries and private notes, plan follow-ups |
| **Secretary** | Run the front desk of one or several doctors: requests, check-in, waiting list |
| **Pharmacy** | Keep its stock, opening hours and on-duty periods up to date |
| **Laboratory** | Publish its tests and send a result to a patient who allows it |
| **Admin** | Verify doctors, manage accounts, read statistics and the history of sensitive actions |

Anyone can also search medicines, see the same molecule under another brand, and find a pharmacy that is open or on duty.

## A look inside

**Patient home:** the place in the waiting room, the next appointment and today's medicines.

![Patient home page](documentation/images/patient-home.png)

**Doctor's dashboard:** the current patient first, then the day, the waiting room and the requests.

![Doctor's dashboard](documentation/images/doctor-dashboard.png)

**Doctor search:** each result shows the next free time.

![Doctor search](documentation/images/doctor-search.png)

**Medical record:** one timeline by year, written by the patient and by their doctors.

![Medical record](documentation/images/medical-record.png)

**On a phone:** patient home, waiting room and doctor's dashboard.

<p>
  <img src="documentation/images/phone-patient-home.png" width="32%" alt="Patient home page on a phone">
  <img src="documentation/images/phone-waiting-room.png" width="32%" alt="Waiting room on a phone: third in line, about 40 minutes">
  <img src="documentation/images/phone-doctor-dashboard.png" width="32%" alt="Doctor's dashboard on a phone">
</p>

## What we took care of

- **No double-booking.** The database itself refuses two accepted appointments at the same time, even when two requests arrive at the same moment.
- **The patient decides.** A doctor sees a medical record or a document only after the patient shares it, and each time a doctor opens one is written down.
- **AI only copies.** It can read a photo of a prescription or the text of a document. The user checks the result; it never gives advice, a diagnosis or a dose.
- **Accessibility.** The main pages are checked with axe and work with the keyboard, down to a 320 px wide screen.
- **Tests.** 164 unit tests, and 356 end-to-end tests against a real PostgreSQL database.

## How it is built

```mermaid
flowchart LR
    user([User]) --> web["Web app<br/>Next.js, React, Tailwind"]
    web -->|"JSON + login cookie"| api["API<br/>NestJS, TypeScript"]
    api -->|Prisma| db[("PostgreSQL<br/>on Neon")]
    api -->|photo or PDF to read| ai["Claude API"]
```

The API is a modular monolith: one program, split into modules by subject. It holds all the rules and permissions, so the web app never talks to the database.

```
apps/api         NestJS backend
apps/web         Next.js web app
documentation/   Requirements, architecture, design patterns, report
CLAUDE.md        Shared progress / handoff file
```

## Run it locally

```bash
npm install
# Connect to the Neon database: see "Database (Neon)" in CLAUDE.md. It creates .env.local.
# Then add the other values listed in .env.example.
npm run db:deploy                  # create the tables
npm run db:seed                    # add fake demo data
npm run dev:api                    # http://localhost:4000/api
npm run dev:web                    # http://localhost:3000, in a second terminal
npm test                           # unit tests, no database needed
```

The demo accounts are listed in [documentation/06-database-design.md](documentation/06-database-design.md#demo-accounts). Reading prescriptions and documents needs an `ANTHROPIC_API_KEY`; everything else works without it.

## Documentation

| Read | To learn |
|---|---|
| [Functional requirements](documentation/03-functional-requirements.md) | What each part must do |
| [System architecture](documentation/07-system-architecture.md) | The modules and the path of a request |
| [Database design](documentation/06-database-design.md) | Tables, rules kept by the database, demo accounts |
| [Design patterns](documentation/08-design-patterns.md) | Which patterns we use, and where |
| [API specification](documentation/09-api-specification.md) | Routes and permissions |
| [Security and privacy](documentation/10-security-and-privacy.md) | How accounts and health data are protected |
| [UI and UX](documentation/11-ui-ux.md) | Screens, design and accessibility |
| [Testing](documentation/12-testing.md) | What is tested, and how |
| [Decision log](documentation/13-decision-log.md) | What we decided, and why |

## How we work

Every feature is built on its own `feature/*` branch and merged into `main` through a pull request reviewed by another teammate. See [CLAUDE.md](CLAUDE.md) for the plan and current status.
