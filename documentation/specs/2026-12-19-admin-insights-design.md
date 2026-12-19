# Admin statistics and history: design

Approved by Youssef on 2026-12-19. Row 12 of the final product plan, without abuse reports.

## What

`/admin/insights` ("Statistiques"), admins only, linked from `/admin`.

1. **Numbers.** Now: active accounts by role, doctors to verify, pharmacies. Over the last 7, 30 or 90 days, today included, by the day of the appointment: the total, completed, cancelled, missed and other, one bar per day, and the five most requested specialties.
2. **History.** The rows of `audit_logs`, newest first, 20 per page, filtered by type and by date. Read-only.

## Decisions

- **Totals only, calculated at each visit.** They can't disagree with the data. An appointment that was moved counts once: the old one (`rescheduled`) is left out.
- **The history never says which patient** (Youssef, option A): "Dr Amira a ouvert un dossier médical". Who sees which doctor is already health information.
- **So patients aren't named either when they act.** "Sami a partagé son dossier" just before "Dr Amira a ouvert un dossier" would say the same thing. Only a professional is named, and only for a professional action. The names are left out by the API, not by the page.
- The API doesn't send the id of the record, document or account either.
- No migration: the history is read from the table that exists. With millions of rows it would need an index on the date.

## API

- `GET /admin/insights?days=7|30|90` (30 by default)
- `GET /admin/history?type=&from=&to=&page=`, `type`: `health`, `accounts`, `family` or `lists`; days in Tunis, both included

## Left out

Abuse reports, export, statistics per doctor.

## Tests

Access (401, 403), refused parameters, the counts on a date far away, a moved appointment counted once, days in Tunis, the filters, and that no patient's name or id is in the answer.
