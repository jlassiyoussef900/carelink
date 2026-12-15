# Decision log

_To be written. See documentation/README.md for the owner._

| Date | Decision | Why |
|---|---|---|
| 2026-12-15 | Modular monolith (one NestJS app) | Two students, 9 days: least operational complexity |
| 2026-12-15 | npm workspaces (not pnpm/Turborepo) | Already installed, no extra tooling needed |
| 2026-12-15 | Web + API first, mobile optional | Fits the deadline; mobile is a bonus feature |
| 2026-12-15 | Removed `@nestjs/observe` added by the Nest generator | It sends telemetry to a third party; not needed and conflicts with our privacy rules |
| 2026-12-15 | Feature branches + cross-reviewed PRs | Professor must see both teammates' commits and branches |
| 2026-12-15 | Hosted Neon PostgreSQL instead of local Docker | No Docker/PostgreSQL on Youssef's PC; nothing to install, both of us can reach the same database |
