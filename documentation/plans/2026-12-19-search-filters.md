# Search filters: plan

Spec: `documentation/specs/2026-12-19-search-filters-design.md`. Built on `feature/account`. Everything runs on a temporary Neon branch.

1. **Schema:** migration `20261219220000_search_filters`, demo doctors with languages and types.
2. **Free times:** `AvailabilityService.nextFreeSlots(doctorIds)` shares its query and calculation with `getFreeSlots`.
3. **Search:** parameters `language`, `consultationType`, `within`, `sort`; `nextSlot` in each result. Tests: same time as the booking page, days off, a taken slot, order, pages without overlap, each filter, wrong values.
4. **Profile:** both lists saved, without duplicates, at least one type.
5. **Web:** search form, result card, doctor page, profile form.
6. **Checks and docs:** build, lint, unit, full e2e, browser and axe at 1280, 390 and 320 px; docs 03, 06, 09, 11, 12, 13 and `CLAUDE.md`; pull request.
