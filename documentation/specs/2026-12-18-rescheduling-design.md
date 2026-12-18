# Rescheduling: design

Date: 2026-12-18. Owner: Youssef. Branch: `feature/rescheduling`. Row 1 of "Final product plan" in `CLAUDE.md`.

## Goal

Move an appointment to another free time of the same doctor (master brief 5.1 and 5.3). **A patient never loses a confirmed time:** the old one is kept until the new one is accepted (decided by Youssef).

No migration: `rescheduled`, `rescheduled_from_id` and `appointment_rescheduled` already exist.

## Rules

| Who | Moves | Result |
|---|---|---|
| Patient | their **pending** request | Replaced at once: the old one becomes `rescheduled`, the new one is `pending` and points to it |
| Patient | their **confirmed** appointment | A new `pending` **move request** that points to it. The old one stays `confirmed` |
| Doctor or their secretary | a **confirmed** appointment | Done at once: the new one is `confirmed`, the old one becomes `rescheduled` |

- Only before the appointment starts, only to a **free slot of the same doctor**, never overlapping the patient's other appointments (the one being moved doesn't count).
- **One waiting move per appointment**, and a waiting move request can't itself be moved (withdraw it, then move the original again).
- **Accepting a move request** (confirming it): in the same transaction the old appointment becomes `rescheduled`; if the old one is no longer `confirmed`, the confirmation is refused (409) and nothing changes. Other requests for the new time are closed as for any confirmation.
- **A move request that is refused, withdrawn, or closed because someone else got that time** loses its link to the old appointment, which stays as it was and can be moved again. (`rescheduled_from_id` is unique, so the link must go, or the appointment could never be moved again.)
- **When the old appointment leaves `confirmed`** in any other way (cancelled, checked in, absent), its waiting move request is closed too.
- Staff moves close the other requests for the new time, like a confirmation.

## API

`POST /appointments/:id/reschedule` with `{ startsAt }` (same format as booking). Who: the patient of the appointment, its doctor, or that doctor's secretary. Answers the new appointment (201).

Errors: 404 (not yours or unknown), 403 (not allowed for your role, e.g. staff moving a pending request), 409 (already started, not movable, a move already waiting, the time isn't free, the patient is busy then), 400 (bad body).

Every appointment view gets:
- `canReschedule`: whether the person asking may move it now.
- `movedFrom`: on a new appointment, `{ id, startsAt, status }` of the one it moves. Its status tells a move request (old one still `confirmed`) from a request that replaced another (old one `rescheduled`).
- `movedTo`: on a `rescheduled` appointment, where it went.
- `pendingMove`: on an appointment with a waiting move request, `{ id, startsAt, status }` of that request.

## Notifications

| Event | Who is told | Message |
|---|---|---|
| Patient asks to move | Doctor and secretaries | "Demande de déplacement d’un rendez-vous." (`appointment_rescheduled`) |
| Staff moves | Patient | "Votre rendez-vous a été déplacé." (`appointment_rescheduled`) |
| Move request accepted | Patient | "Le déplacement de votre rendez-vous est accepté." (`appointment_confirmed`) |
| Move request refused | Patient | "Le déplacement n’a pas été accepté : votre rendez-vous reste à l’heure prévue." (`appointment_cancelled`) |

## Web

- "Mes rendez-vous": "Déplacer" on each appointment with `canReschedule`; it opens the doctor's free times (the same list as on `/doctors/[id]`), then a confirmation. A move request shows "Demande de déplacement (rendez-vous actuel : …)"; the old appointment shows "Déplacement demandé au …". Withdrawing a request is "Annuler". The history label of `rescheduled` becomes "Déplacé".
- Doctor and secretary dashboards: "Déplacer" on confirmed appointments with `canReschedule`, and the same notes on move requests.

## Tests

- Unit: `canReschedule` for each status, role and time.
- e2e: the three moves in the table; a move to a taken time, to another doctor's time, overlapping the patient's other appointment, after the start, twice; accepting a move frees the old slot; refusing keeps the old one and allows a new move; cancelling the old one closes the move; someone else's confirmation closes the move; access (other patient, other doctor, a secretary of another doctor); two moves of the same appointment at the same moment give one 201 and one 409.
