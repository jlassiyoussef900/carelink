# Design patterns

| Pattern | What it solves here |
|---|---|
| [State machine](#state-machine-the-status-of-an-appointment) | Only allowed steps for an appointment |
| [Observer](#observer-notifications) | Notifications without coupling |
| [Modular monolith](#modular-monolith) | Two people working on one API |
| [Dependency injection](#dependency-injection) | Replacing the database in tests |
| [Guard](#guard-who-can-call-a-route) | Login and roles checked before the code runs |
| [Data mapper](#data-mapper-prisma) | No SQL in the features, no private data in answers |
| [DTO and validation](#dto-and-validation) | No invalid data in the services |

The architecture around them is in [07-system-architecture.md](07-system-architecture.md).

## State machine: the status of an appointment

**Problem.** An appointment has eight statuses. With `if` checks spread over the code, it is easy to allow a wrong step, such as completing a cancelled appointment.

**Solution.** One table lists every allowed step, who can do it and when. Anything that isn't in the table is refused.

**Where.** `apps/api/src/appointments/transitions.ts`

```mermaid
stateDiagram-v2
    [*] --> pending: patient books
    pending --> confirmed: clinic, before the start
    pending --> cancelled: patient or clinic
    pending --> rescheduled: patient moves the request
    confirmed --> cancelled: patient or clinic, before the start
    confirmed --> rescheduled: clinic moves it, or accepts the patient's move
    confirmed --> checked_in: clinic, same day
    confirmed --> no_show: clinic, after the start
    checked_in --> in_progress: doctor
    in_progress --> completed: doctor
    completed --> [*]
    cancelled --> [*]
    no_show --> [*]
    rescheduled --> [*]
```

"Clinic" is the doctor or their secretary.

`rescheduled` is reached by moving (`POST /appointments/:id/reschedule`), not through `PATCH /status`. The new appointment points to the old one (`rescheduled_from_id`). Who can move what, and when, is `rescheduleProblem()` in the same file, with its own unit tests; it also gives the pages `canReschedule`.

**A move that waits.** A patient's move of a confirmed appointment is a new `pending` request linked to it, while the old one stays `confirmed`. Confirming that request also sets the old one to `rescheduled`, in the same transaction, and fails (409) if the old one changed meanwhile. A move request that ends otherwise drops its link, so the old appointment can be moved again (the link is unique).

**Benefits**
- The rules are in one place and tested without a database.
- The same table tells the web pages which buttons to show (`nextStatuses`), so the pages and the API can't disagree.

**Two changes at the same moment.** The update also asks for the old status (`WHERE id = ... AND status = 'pending'`). If someone else changed it first, no row matches and the API answers 409.

**Several requests for one slot.** Confirming one cancels the others in the same transaction: either both happen or neither. The doctor's row is locked first (`SELECT … FOR NO KEY UPDATE`), so two confirmations at once run one after the other instead of blocking each other. A booking takes a shared lock on the same row and checks the time again, so a confirmation at that moment is either seen by the booking, or waits and then closes it. A move does the same: a patient's move takes the shared lock, a clinic's move (which confirms) the stronger one. It also locks the appointment it moves, so two moves of the same appointment at once give one 201 and one 409 (tested on a real database).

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

## Modular monolith

**Problem.** Two people build one API in nine days. Separate services would be too much work to run and connect, but one big block of code would cause constant conflicts.

**Solution.** One program, split into modules by subject. A module shares only what it lists in `exports`.

**Where.** `apps/api/src/app.module.ts` and each `*.module.ts`

**Benefits**
- Each person works in their own folders.
- One program to start, test and deploy.
- A module could become a separate service later, because its borders are already clear.

## Dependency injection

**Problem.** If a service creates its own database connection, it can't be tested without that database.

**Solution.** A class asks for what it needs in its constructor, and NestJS provides it.

```ts
@Injectable()
export class AvailabilityService {
  constructor(private readonly prisma: PrismaService) {}
}
```

**Where.** Every service and guard.

**Benefits.** Tests give the API another `PrismaService`. Ours use a transaction that is always rolled back, so they run on the shared database and leave nothing behind (`apps/api/test/start-api.ts` and `rolled-back.ts`).

## Guard: who can call a route

**Problem.** Every protected route must check the login and the role. If that code is copied into each route, one day it will be forgotten.

**Solution.** Guards run before the route. The route only declares who it is for.

```ts
@Controller('appointments')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('patient', 'doctor')
export class AppointmentsController {}
```

| Step | Job |
|---|---|
| `SessionGuard` | Runs on every route. Finds the user of the token, and never refuses |
| `ActingForGuard` | Runs on every route. With the header `X-Patient-Id`, checks the family link, then replaces the user by that patient |
| `JwtAuthGuard` | Refuses visitors who aren't logged in (401) |
| `RolesGuard` | Refuses the wrong role (403) |

The short form `@CurrentUser('doctor')` does the last two steps for routes with one role.

**Acting for a family member.** The services only know "the patient of this request". So one guard decides who that is, and no service needs a family rule. A route says which access it needs, and a route that says nothing refuses the header:

```ts
@Post()
@ActsFor('treatments', 'guardian')
```

`@Actor()` gives the person who is really logged in, for the audit log and the author of a record entry.

**Where.** `apps/api/src/family/acting-for.guard.ts`, `apps/api/src/auth/` and `apps/api/src/common/current-user.ts`

**Limit.** A guard knows the role, not the owner. "Is this appointment mine?" is checked in each service, which answers 404 for someone else's data.

## Data mapper: Prisma

**Problem.** SQL spread through the features is hard to change, and returning a database row as it is can leak private fields.

**Solution.** Prisma maps tables to typed objects. Each service then chooses the fields it reads and shapes the answer in one function.

**Where.** `apps/api/prisma/schema.prisma`, then `toView()` in `appointments.service.ts`, `publicFields` in `doctors.service.ts` and `toAuthUser()` in `auth/auth-user.ts`

**Benefits**
- The compiler finds mistakes in field names.
- A doctor's licence number can't appear on the public page, because it is never read for it.

**Our choice.** Services call Prisma directly. We didn't add repository classes on top, because they would only repeat Prisma's methods.

## DTO and validation

**Problem.** A request can contain anything: missing fields, wrong types, or extra fields such as `verificationStatus: "verified"`.

**Solution.** Each route declares the exact shape it accepts. Anything else gets a 400 before the service runs.

```ts
export const changeStatusSchema = z.strictObject({
  status: z.enum(['confirmed', 'cancelled' /* ... */]),
});
export type ChangeStatus = z.infer<typeof changeStatusSchema>;
```

**Where.** The `*.schemas.ts` files use Zod, where the type comes from the rules and can't differ from them. The login routes still use classes (`auth/dto/`), and we agreed to move them to Zod.
