# Non-functional requirements

Owner: Youssef. Security and privacy are detailed in doc 10 and section 10 of `documentation/report.md`; this page lists the other quality goals and how CareLink meets them (21 December 2026).

| Goal | Requirement | How it is met |
|---|---|---|
| Security | Every private route checks the role and the ownership; passwords hashed with argon2id; limits on login tries | Guards and service checks, doc 10 |
| Privacy | Health information is seen only by the patient and the people they allow; every access by a professional is recorded | Shares, family access and the audit log, doc 10 |
| Reliability | No double booking, even with two requests at the same moment | A PostgreSQL exclusion constraint and row locks, tested on a real database (doc 12) |
| Data integrity | Impossible data is refused by the database, not only by the code | Constraints and checks (section 9 of the report) |
| Maintainability | One TypeScript application split into modules; one validation style (Zod); lint and type checks | Docs 07 and 08 |
| Testability | Each important rule has a test | 164 unit and 371 API tests (21 December), doc 12 |
| Usability | One language (French) and one look on every page; every page shows its loading, empty, success and error states | Doc 11 |
| Accessibility | Keyboard use, announced messages, contrast of 4.5:1 for text; no sideways scrolling from 320 px | Checked with axe at 1280, 390 and 320 px; not with a real screen reader (doc 11) |
| Performance | Pages answer at once for a demo; login about 0.25 s on purpose (password hashing) | Doc 10 |
| Honesty of the data | Estimates are called estimates; text read by AI is marked; all data is invented and labelled | Docs 03 and 11 |
| Localisation | Tunis time for every date, dinars with three decimals, French texts | Docs 06 and 11 |
