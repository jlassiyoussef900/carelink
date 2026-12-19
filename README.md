# CareLink

A Tunisia-first healthcare appointment platform that connects patients with verified doctors, and gives doctors and secretaries the tools to manage appointments, check-in and waiting lists.

University project by **Youssef Jlassi** ([@jlassiyoussef900](https://github.com/jlassiyoussef900)) and **Oumayma Ben Taher** ([@oumaymabentaher](https://github.com/oumaymabentaher)).
**mohamed khalil saddem**
([@khalilsaddem4-hash]
(https://github.com/khalilsaddem4-hash))

## Run it locally

```bash
npm install
# Connect to the Neon database: see "Database (Neon)" in CLAUDE.md. It creates .env.local.
npm run db:deploy                  # create the tables
npm run db:seed                    # add fake demo data
npm run dev:api                    # http://localhost:4000/api
npm run dev:web                    # http://localhost:3000
```

The demo accounts are listed in [documentation/06-database-design.md](documentation/06-database-design.md#demo-accounts).

## Repository layout

```
apps/api         NestJS backend (modular monolith)
apps/web         Next.js web app (patient, doctor, secretary, admin)
documentation/   Requirements, architecture, design patterns, report
CLAUDE.md        Shared progress / handoff file
```

## How we work

Every feature is built on its own `feature/*` branch and merged into `main` through a pull request reviewed by the other teammate. See [CLAUDE.md](CLAUDE.md) for the plan and current status, and [documentation/](documentation/) for the docs.

> All data in this project is fictitious. CareLink is a student project, not a certified medical system.
