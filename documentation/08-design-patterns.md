# Design patterns

Each pattern is added here with the feature that uses it.

## State machine: the status of an appointment

**Problem.** An appointment has eight statuses. With `if` checks spread over the code, it is easy to allow a wrong step, such as completing a cancelled appointment.

**Solution.** One table lists every allowed step, who can do it and when. Anything that isn't in the table is refused.

**Where.** `apps/api/src/appointments/transitions.ts`

```mermaid
stateDiagram-v2
    [*] --> pending: patient books
    pending --> confirmed: doctor, before the start
    pending --> cancelled: patient or doctor
    confirmed --> cancelled: patient or doctor, before the start
    confirmed --> checked_in: doctor, same day
    confirmed --> no_show: doctor, after the start
    checked_in --> in_progress: doctor
    in_progress --> completed: doctor
    completed --> [*]
    cancelled --> [*]
    no_show --> [*]
```

`rescheduled` exists in the database, but no step leads to it yet: it needs booking first.

**Benefits**
- The rules are in one place and tested without a database.
- The same table tells the web pages which buttons to show (`nextStatuses`), so the pages and the API can't disagree.

**Two changes at the same moment.** The update also asks for the old status (`WHERE id = ... AND status = 'pending'`). If someone else changed it first, no row matches and the API answers 409.

**Several requests for one slot.** Confirming one cancels the others in the same transaction: either both happen or neither. The doctor's row is locked first (`SELECT … FOR NO KEY UPDATE`), so two confirmations at once run one after the other instead of blocking each other.

## Observer: notifications

**Problem.** When a status changes, someone must be told. If the appointment code did this itself, it would grow with every new reaction (email, SMS, statistics).

**Solution.** The appointment service announces what happened (`appointment.status_changed`) without knowing who listens. Listeners react on their own.

**Where.** The event is in `apps/api/src/appointments/appointment-events.ts` and the listener in `apps/api/src/notifications/appointment-notifications.ts`. It uses `@nestjs/event-emitter`.

```mermaid
sequenceDiagram
    actor Doctor
    participant Service as AppointmentsService
    participant Events as EventEmitter
    participant Listener as AppointmentNotifications
    Doctor->>Service: confirm
    Service->>Service: check the state machine, save
    Service->>Events: appointment.status_changed
    Events->>Listener: notify
    Listener->>Listener: save a notification for the patient
    Service-->>Doctor: confirmed
```

**Benefits**
- A new reaction is a new listener. The appointment code doesn't change.
- If a notification fails, the error is logged and the appointment keeps its new status.

**Limit.** Events stay inside the running API. If it stops between saving and notifying, that notification is lost, which is acceptable for this project.
