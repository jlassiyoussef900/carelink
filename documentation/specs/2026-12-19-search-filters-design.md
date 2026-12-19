# Search filters: design

Date: 2026-12-19. Owner: Youssef. Branch: `feature/search-filters`. Row 11 of "Final product plan" in `CLAUDE.md` (master brief 5.1).

## Goal

A patient finds a doctor who is free soon, speaks their language, and sees patients where they need.

## Decisions (Youssef, 2026-12-19)

- **Consultation types are "Au cabinet" and "À domicile", as information and a filter only.** Booking doesn't change; a home visit is arranged with the clinic. Choosing the type when booking was left out: it changes booking, moving and the calendar, and needs the patient's address and travel time.
- **No video consultations:** telemedicine is a future feature.

## What is built

- Each result shows the next free time within 14 days, or that there is none. It comes from the same calculation as the booking page (`slotsOf` in `availability.service.ts`), so the two can't disagree.
- New filters: free today, within 3 or 7 days (today included), language, consultation type. New order: earliest free time.
- Doctors tick their languages and consultation types (at least one type) on `/doctor/profile`. This doesn't ask for a new verification. Both show on their public page.
- The filters are in the page address, and wrong values are ignored, as before.

## Data

`doctor_profiles.languages` and `doctor_profiles.consultation_types`: PostgreSQL arrays of enums. The choices are few and fixed, so separate tables would add nothing. Existing doctors get "Au cabinet" and no language.

## Limit

Free times are calculated, not stored. Sorting or filtering by them calculates every matching doctor first. That is fine for hundreds of doctors; with many more, the next free time should be stored.
