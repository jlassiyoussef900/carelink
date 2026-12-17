# Design: `feature/patient-dashboard` (my appointments, cancel)

Owner: Youssef. Status: design agreed 2026-12-17, not built yet.

Depends on (all merged in `main`):
- `feature/booking` (PR #15): `POST /appointments`, `ACTIVE_STATUSES` in `appointments/booking.ts`.
- `feature/appointment-lifecycle` (PR #7): the state machine, `PATCH /appointments/:id/status`, `nextStatuses`.
- `feature/doctor-dashboard` (PR #8): `GET /doctors/me/dashboard` (the model for this route), the web types `Appointment` and `AppointmentStatus`, and closing the other requests of a slot once one is confirmed.

**Branch:** `feature/patient-dashboard`, from `main` after #8 was merged.

## Decisions

| Question | Decision | Why |
|---|---|---|
| Cancelled appointments | One label, "Annulé", for every cancelled one | The database keeps only the status `cancelled`: not who cancelled, not the reason, not whether it was confirmed before. Telling them apart needs a migration (Oumayma has one open in #11) or reading the notification text (fragile). The notification gives the reason |
| What the page lists | Two sections: "À venir" (active and not ended, soonest first) and "Historique" (everything else, newest first, last 20) | Enough for a patient and for the demo; a refused request doesn't vanish without a trace |
| Paging | None: the history shows the last 20 | YAGNI with 7 days left |
| API shape | `GET /patients/me/appointments` returns `{ upcoming, history }` | Mirrors `GET /doctors/me/dashboard`; the server decides the split, so the page stays simple |
| Patient without a patient profile | Two empty lists, not an error | Nothing to show is not a mistake |
| Cancel | The existing `PATCH /appointments/:id/status` with `cancelled`; the button shows only when `nextStatuses` includes `cancelled` | The state machine already decides; no new rule |
| Notifications | Not on this page | Oumayma's #11 adds the notifications page |
| Language | French page; the API errors of this route stay as Nest gives them | Same as the doctor pages; the page shows its own French text |

## API (`apps/api/src/appointments/`)

`GET /api/patients/me/appointments`. Logged-in **patient** only.

- New `patient-appointments.controller.ts`, `@Controller('patients/me/appointments')`, like `doctor-dashboard.controller.ts`: `@CurrentUser('patient')` (401 when not logged in, 403 without the `patient` role) and a strict empty query schema (an unknown parameter gives 400).
- New `AppointmentsService.getPatientAppointments(user)`. With `now = new Date()`:
  - `upcoming`: `status in ACTIVE_STATUSES` (pending, confirmed, checked_in, in_progress) **and** `endsAt > now`. Order: `startsAt` ascending, then `createdAt`.
  - `history`: every other appointment of the patient (`NOT` the condition above). Order: `startsAt` descending. At most 20 (`HISTORY_LIMIT`).
  - Both only read rows where `patient.userId = user.id`, so nobody sees someone else's appointments.
  - Each row goes through `toView(row, 'patient')`, so it has the usual shape and the patient's `nextStatuses`.
- Answer: `{ upcoming: Appointment[], history: Appointment[] }`.

| Error | When |
|---|---|
| 400 | Unknown query parameter |
| 401 | Not logged in |
| 403 | Not a patient |

An active appointment whose end has passed (for example a request nobody answered) is in the history, with its real status.

## Web (`apps/web/src/app/patient/appointments/`)

- `page.tsx`: `<RequireAuth roles={['patient']}>`, `<main lang="fr">`, title "Mes rendez-vous", metadata title "Mes rendez-vous | CareLink".
- `patient-appointments.tsx` (client): loads the route, shows the two sections.
- Each row: "Dr First Last", specialty name, day and time in Tunis ("lundi 21 décembre, 09:00 à 09:30"), and a status label:

| Status | Label (upcoming) | Label (history) |
|---|---|---|
| `pending` | En attente de confirmation | Sans réponse |
| `confirmed` | Confirmé | Confirmé |
| `checked_in` | Arrivé | Arrivé |
| `in_progress` | En consultation | En consultation |
| `completed` | | Terminé |
| `cancelled` | | Annulé |
| `no_show` | | Absent |
| `rescheduled` | | Reporté |

- "Annuler" button when `nextStatuses` includes `cancelled`. First `window.confirm("Annuler votre rendez-vous avec Dr … le … ? Ce choix est définitif.")`, then `PATCH`, then the list reloads. While sending, the buttons are disabled.
- States:
  - Loading: "Chargement de vos rendez-vous…" (`role="status"`).
  - Load failed: message and "Réessayer" (`role="alert"`).
  - No upcoming appointment: "Aucun rendez-vous à venir." and a link "Trouver un médecin" to `/doctors`.
  - Empty history: "Aucun rendez-vous passé."
  - Cancel failed (`role="alert"`): 401 "Votre session a expiré. Reconnectez-vous."; 409 "Ce rendez-vous vient de changer. La liste est à jour."; other "Le service ne répond pas. Réessayez dans un instant." The list reloads after a 409.
- Links:
  - Header (`site-header.tsx`): "Mes rendez-vous" for a logged-in patient, before the user's name.
  - After a booking (`free-slots.tsx`): the green message gets a link "Voir mes rendez-vous".

## Tests

e2e (`apps/api/test/patient-appointments.e2e-spec.ts`, rolled back like the other tests):
- 401 when not logged in; 403 for a doctor; 400 for an unknown parameter.
- A patient sees only their own appointments, not another patient's.
- The split: a future pending and a future confirmed in `upcoming` (soonest first); a future cancelled, a past completed and a past pending in `history` (newest first).
- `nextStatuses` is `['cancelled']` for a future pending one.
- The history keeps the newest 20 of 21.
- A user with the `patient` role and no patient profile gets `{ upcoming: [], history: [] }`.

The cancel rules themselves are already tested by the lifecycle.

Manual browser check by Youssef: list, cancel (confirm and refuse the dialog), header link, link after a booking, empty state.

## Docs

`documentation/03-functional-requirements.md` (PD-1…), `09-api-specification.md` (the route), `11-ui-ux.md` (the page and its states), `13-decision-log.md` (one label for cancelled, two sections with a 20 limit).
