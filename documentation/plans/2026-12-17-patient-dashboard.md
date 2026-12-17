# Patient Dashboard Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A logged-in patient sees their upcoming appointments and their history on `/patient/appointments`, and cancels one when the state machine allows it.

**Architecture:** One new read route, `GET /patients/me/appointments`, in Oumayma's `appointments` module, built like her `GET /doctors/me/dashboard`: a small controller, one service method that runs two Prisma queries and returns `{ upcoming, history }` through the existing `toView()`. Cancelling reuses `PATCH /appointments/:id/status`. The web page is a client component like `apps/web/src/app/doctor/dashboard/dashboard.tsx`.

**Tech Stack:** NestJS 12 (ESM, Zod via `@Query({ schema })`), Prisma 7, Vitest + Supertest e2e on Neon (rolled back), Next.js + React + Tailwind.

Spec: `documentation/specs/2026-12-17-patient-dashboard-design.md`.

---

## File map

| File | Task | What |
|---|---|---|
| `apps/api/test/patient-appointments.e2e-spec.ts` (new) | 1, 2 | e2e tests |
| `apps/api/src/appointments/appointments.schemas.ts` | 1 | `patientAppointmentsQuerySchema` |
| `apps/api/src/appointments/patient-appointments.controller.ts` (new) | 1 | the route |
| `apps/api/src/appointments/appointments.module.ts` | 1 | registers the controller |
| `apps/api/src/appointments/appointments.service.ts` | 2 | `getPatientAppointments()` |
| `apps/web/src/lib/types.ts` | 3 | `PatientAppointments` |
| `apps/web/src/app/patient/appointments/patient-appointments.tsx` (new) | 3 | the list and cancel |
| `apps/web/src/app/patient/appointments/page.tsx` (new) | 3 | the page |
| `apps/web/src/components/site-header.tsx` | 4 | "Mes rendez-vous" link |
| `apps/web/src/app/doctors/[id]/free-slots.tsx` | 4 | "Voir mes rendez-vous" after booking |
| `documentation/03-…`, `09-…`, `11-…`, `13-…` | 6 | docs |
| `CLAUDE.md` | 7 | handoff |

Commands run from the repo root. After any build, `git checkout -- apps/api/tsconfig.build.tsbuildinfo` before committing.

---

### Task 1: The route and its access rules

**Files:**
- Create: `apps/api/test/patient-appointments.e2e-spec.ts`
- Create: `apps/api/src/appointments/patient-appointments.controller.ts`
- Modify: `apps/api/src/appointments/appointments.schemas.ts` (append)
- Modify: `apps/api/src/appointments/appointments.module.ts`
- Modify: `apps/api/src/appointments/appointments.service.ts` (a stub, finished in Task 2)

- [ ] **Step 1: Write the failing access tests**

Create `apps/api/test/patient-appointments.e2e-spec.ts`:

```ts
import { startApi } from './start-api.js';

const anyId = '01a27b13-0000-7000-8000-000000000000';
const path = '/patients/me/appointments';

describe('patient appointments access', () => {
  it('needs a login', async () => {
    await (await startApi({})).get(path).expect(401);
  });

  it('is refused to a doctor', async () => {
    const api = await startApi({}, { id: anyId, roles: ['doctor'] });
    await api.get(path).expect(403);
  });

  it('refuses an unknown parameter', async () => {
    const api = await startApi({}, { id: anyId, roles: ['patient'] });
    await api.get(`${path}?page=2`).expect(400);
  });
});
```

- [ ] **Step 2: Run it, expect 404s**

Run: `npm run test:e2e -w api -- patient-appointments`
Expected: 3 failures, "expected 401/403/400, got 404" (the route doesn't exist).

- [ ] **Step 3: Query schema**

Append to `apps/api/src/appointments/appointments.schemas.ts`:

```ts

/** The patient's list takes no parameter; an unknown one is refused. */
export const patientAppointmentsQuerySchema = z.strictObject({});
export type PatientAppointmentsQuery = z.infer<
  typeof patientAppointmentsQuerySchema
>;
```

- [ ] **Step 4: Service stub**

In `apps/api/src/appointments/appointments.service.ts`, add this method right after `getDoctorDashboard()` (Task 2 replaces its body):

```ts
  /** A patient's appointments still to come, and the newest of the others. */
  async getPatientAppointments(user: AuthUser) {
    void user;
    return { upcoming: [], history: [] };
  }
```

- [ ] **Step 5: Controller**

Create `apps/api/src/appointments/patient-appointments.controller.ts`:

```ts
import { Controller, Get, Query } from '@nestjs/common';
import { CurrentUser, type AuthUser } from '../common/current-user.js';
import {
  patientAppointmentsQuerySchema,
  type PatientAppointmentsQuery,
} from './appointments.schemas.js';
import { AppointmentsService } from './appointments.service.js';

@Controller('patients/me/appointments')
export class PatientAppointmentsController {
  constructor(private readonly appointments: AppointmentsService) {}

  @Get()
  list(
    // 401 when nobody is logged in, 403 without the patient role.
    @CurrentUser('patient') user: AuthUser,
    // Only validates: an unknown parameter gives 400.
    @Query({ schema: patientAppointmentsQuerySchema })
    _query: PatientAppointmentsQuery,
  ) {
    return this.appointments.getPatientAppointments(user);
  }
}
```

- [ ] **Step 6: Register it**

In `apps/api/src/appointments/appointments.module.ts`, import it and add it to `controllers`:

```ts
import { PatientAppointmentsController } from './patient-appointments.controller.js';
```

```ts
  controllers: [
    AppointmentsController,
    DoctorDashboardController,
    PatientAppointmentsController,
  ],
```

- [ ] **Step 7: Run the tests and lint**

Run: `npm run test:e2e -w api -- patient-appointments` → Expected: 3 pass.
Run: `npm run lint -w api` → Expected: no warning. If oxlint flags `_query` as unused, keep the parameter (it's what runs the validation) and add `// oxlint-disable-next-line no-unused-vars` above it.

- [ ] **Step 8: Commit**

```bash
git checkout -- apps/api/tsconfig.build.tsbuildinfo
git add apps/api/src/appointments apps/api/test/patient-appointments.e2e-spec.ts
git commit -m "feat(patient-dashboard): add GET /patients/me/appointments route

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 2: Upcoming and history

**Files:**
- Modify: `apps/api/test/patient-appointments.e2e-spec.ts` (append)
- Modify: `apps/api/src/appointments/appointments.service.ts`

- [ ] **Step 1: Write the failing tests**

At the top of `apps/api/test/patient-appointments.e2e-spec.ts`, add:

```ts
import type {
  AppointmentStatus,
  Prisma,
} from '../src/generated/prisma/client.js';
import { useRolledBack } from './rolled-back.js';
```

Append at the end:

```ts
describe.skipIf(!process.env.DATABASE_URL)('patient appointments', () => {
  const rolledBack = useRolledBack();
  const ids = (rows: { id: string }[]) => rows.map((row) => row.id);

  async function setup(tx: Prisma.TransactionClient) {
    const name = crypto.randomUUID();
    const newUser = () => ({
      create: {
        email: `${crypto.randomUUID()}@test.invalid`,
        passwordHash: 'x',
        firstName: 'Test',
        lastName: 'Test',
      },
    });
    const doctor = await tx.doctorProfile.create({
      data: {
        licenseNumber: name,
        user: newUser(),
        city: { create: { name, governorate: name } },
        specialty: { create: { name } },
      },
    });
    const patient = await tx.patientProfile.create({ data: { user: newUser() } });
    const other = await tx.patientProfile.create({ data: { user: newUser() } });
    /** A 30-minute appointment with the test doctor. */
    const book = (
      status: AppointmentStatus,
      startsAt: string,
      patientId = patient.id,
    ) =>
      tx.appointment.create({
        data: {
          doctorId: doctor.id,
          patientId,
          status,
          startsAt: new Date(startsAt),
          endsAt: new Date(new Date(startsAt).getTime() + 30 * 60_000),
        },
      });
    const api = await startApi(tx, { id: patient.userId, roles: ['patient'] });
    return { doctor, other, book, api };
  }

  it('splits upcoming and history, each in its order, and shows only mine', () =>
    rolledBack(async (tx) => {
      const { doctor, other, book, api } = await setup(tx);
      const later = await book('confirmed', '2030-01-08T08:00:00.000Z');
      const sooner = await book('pending', '2030-01-07T08:00:00.000Z');
      const cancelled = await book('cancelled', '2030-01-09T08:00:00.000Z');
      const done = await book('completed', '2020-01-06T08:00:00.000Z');
      const unanswered = await book('pending', '2020-01-07T08:00:00.000Z');
      await book('pending', '2030-01-07T09:00:00.000Z', other.id);

      const { body } = await api.get(path).expect(200);

      expect(ids(body.upcoming)).toEqual([sooner.id, later.id]);
      expect(ids(body.history)).toEqual([cancelled.id, unanswered.id, done.id]);
      expect(body.upcoming[0]).toMatchObject({
        status: 'pending',
        startsAt: '2030-01-07T08:00:00.000Z',
        doctor: { id: doctor.id, specialty: { name: expect.any(String) } },
        nextStatuses: ['cancelled'],
      });
    }));

  it('keeps the newest 20 in the history', () =>
    rolledBack(async (tx) => {
      const { book, api } = await setup(tx);
      const days = Array.from({ length: 21 }, (_, i) => i + 1);
      const rows = [];
      for (const day of days) {
        const date = `2020-01-${String(day).padStart(2, '0')}T08:00:00.000Z`;
        rows.push(await book('cancelled', date));
      }

      const { body } = await api.get(path).expect(200);

      expect(body.history).toHaveLength(20);
      expect(body.history[0].id).toBe(rows[20].id);
      expect(ids(body.history)).not.toContain(rows[0].id);
    }));

  it('answers empty lists to a patient without a patient profile', () =>
    rolledBack(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: `${crypto.randomUUID()}@test.invalid`,
          passwordHash: 'x',
          firstName: 'Test',
          lastName: 'Test',
        },
      });
      const api = await startApi(tx, { id: user.id, roles: ['patient'] });
      await api.get(path).expect(200, { upcoming: [], history: [] });
    }));
});
```

- [ ] **Step 2: Run them, expect failures**

Run: `npm run test:e2e -w api -- patient-appointments`
Expected: the first two fail (empty lists from the stub); the third and the 3 access tests pass.

- [ ] **Step 3: Implement**

In `apps/api/src/appointments/appointments.service.ts`, add next to `person` at the top:

```ts
/** How many past or closed appointments the patient's history shows. */
const HISTORY_LIMIT = 20;
```

Replace the stub from Task 1 with:

```ts
  /**
   * A patient's active appointments that haven't ended (soonest first), and
   * the newest of all the others. Only the logged-in patient's own.
   */
  async getPatientAppointments(user: AuthUser) {
    const mine = { patient: { userId: user.id } };
    const upcoming = {
      status: { in: [...ACTIVE_STATUSES] },
      endsAt: { gt: new Date() },
    } satisfies Prisma.AppointmentWhereInput;
    const [upcomingRows, historyRows] = await Promise.all([
      this.prisma.appointment.findMany({
        where: { ...mine, ...upcoming },
        select: appointmentFields,
        orderBy: [{ startsAt: 'asc' }, { createdAt: 'asc' }],
      }),
      this.prisma.appointment.findMany({
        where: { ...mine, NOT: upcoming },
        select: appointmentFields,
        orderBy: [{ startsAt: 'desc' }, { createdAt: 'desc' }],
        take: HISTORY_LIMIT,
      }),
    ]);
    const views = (rows: AppointmentRow[]) =>
      rows.map((row) => toView(row, 'patient'));
    return { upcoming: views(upcomingRows), history: views(historyRows) };
  }
```

- [ ] **Step 4: Run the tests**

Run: `npm run test:e2e -w api -- patient-appointments` → Expected: 6 pass.
Run: `npm run lint -w api && npm test` → Expected: no warning, all unit tests pass.

- [ ] **Step 5: Commit**

```bash
git checkout -- apps/api/tsconfig.build.tsbuildinfo
git add apps/api/src/appointments/appointments.service.ts apps/api/test/patient-appointments.e2e-spec.ts
git commit -m "feat(patient-dashboard): list upcoming appointments and the last 20 others

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 3: The page

**Files:**
- Modify: `apps/web/src/lib/types.ts` (append)
- Create: `apps/web/src/app/patient/appointments/patient-appointments.tsx`
- Create: `apps/web/src/app/patient/appointments/page.tsx`

Read `apps/web/AGENTS.md` first. The style follows `apps/web/src/app/doctor/dashboard/dashboard.tsx`.

- [ ] **Step 1: Type**

Append to `apps/web/src/lib/types.ts`:

```ts

/** `GET /patients/me/appointments`. */
export type PatientAppointments = {
  /** Active and not ended, soonest first. */
  upcoming: Appointment[];
  /** Everything else, newest first, at most 20. */
  history: Appointment[];
};
```

- [ ] **Step 2: The list**

Create `apps/web/src/app/patient/appointments/patient-appointments.tsx`:

```tsx
"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { api, ApiError } from "@/lib/api";
import type {
  Appointment,
  AppointmentStatus,
  PatientAppointments as Lists,
} from "@/lib/types";

const timeZone = "Africa/Tunis";

const dayFormat = new Intl.DateTimeFormat("fr-FR", {
  timeZone,
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});
const timeFormat = new Intl.DateTimeFormat("fr-FR", {
  timeZone,
  hour: "2-digit",
  minute: "2-digit",
});

/** Statuses read the same in both lists, except a request nobody answered. */
const statusText: Record<AppointmentStatus, string> = {
  pending: "En attente de confirmation",
  confirmed: "Confirmé",
  checked_in: "Arrivé",
  in_progress: "En consultation",
  completed: "Terminé",
  cancelled: "Annulé",
  no_show: "Absent",
  rescheduled: "Reporté",
};

function label(status: AppointmentStatus, past: boolean): string {
  return past && status === "pending" ? "Sans réponse" : statusText[status];
}

const statusStyle: Partial<Record<AppointmentStatus, string>> = {
  pending: "bg-amber-50 text-amber-900",
  confirmed: "bg-teal-50 text-teal-900",
  cancelled: "bg-slate-100 text-slate-700",
  no_show: "bg-red-50 text-red-900",
};

function explain(error: unknown): string {
  switch (error instanceof ApiError && error.status) {
    case 401:
      return "Votre session a expiré. Reconnectez-vous.";
    case 409:
      return "Ce rendez-vous vient de changer. La liste est à jour.";
    default:
      return "Le service ne répond pas. Réessayez dans un instant.";
  }
}

export function PatientAppointments() {
  const [data, setData] = useState<Lists>();
  const [loadFailed, setLoadFailed] = useState(false);
  const [busyId, setBusyId] = useState<string>();
  const [error, setError] = useState<string>();
  const lastLoad = useRef(0);

  const load = useCallback(async () => {
    // Only the newest answer counts, whichever arrives first.
    const thisLoad = ++lastLoad.current;
    try {
      const loaded = await api<Lists>("/patients/me/appointments");
      if (thisLoad !== lastLoad.current) return;
      setData(loaded);
      setLoadFailed(false);
    } catch {
      if (thisLoad === lastLoad.current) setLoadFailed(true);
    }
  }, []);

  useEffect(() => {
    // Outside the effect body, so no state is set while rendering.
    const first = setTimeout(load);
    return () => clearTimeout(first);
  }, [load]);

  async function cancel(appointment: Appointment) {
    const { doctor } = appointment;
    const start = new Date(appointment.startsAt);
    if (
      !window.confirm(
        `Annuler votre rendez-vous avec Dr ${doctor.firstName} ${doctor.lastName}, ${dayFormat.format(start)} à ${timeFormat.format(start)} ? Ce choix est définitif.`,
      )
    ) {
      return;
    }
    setBusyId(appointment.id);
    setError(undefined);
    try {
      await api(`/appointments/${appointment.id}/status`, {
        method: "PATCH",
        body: { status: "cancelled" },
      });
    } catch (caught) {
      setError(explain(caught));
    }
    await load();
    setBusyId(undefined);
  }

  if (!data) {
    return loadFailed ? (
      <div role="alert" className="mt-8">
        <p>Vos rendez-vous ne s’affichent pas. Réessayez dans un instant.</p>
        <button onClick={load} className={`${secondaryButton} mt-4`}>
          Réessayer
        </button>
      </div>
    ) : (
      <p role="status" className="mt-8">
        Chargement de vos rendez-vous…
      </p>
    );
  }

  const rowProps = { busyId, onCancel: cancel };

  return (
    <>
      {error && (
        <p
          role="alert"
          className="mt-6 rounded-lg bg-red-50 px-4 py-3 text-red-900"
        >
          {error}
        </p>
      )}

      <section aria-labelledby="upcoming-title" className="mt-8">
        <h2 id="upcoming-title" className="text-lg font-semibold">
          À venir
        </h2>
        {data.upcoming.length === 0 ? (
          <p className="mt-2 text-slate-600">
            Aucun rendez-vous à venir.{" "}
            <Link href="/doctors" className="font-medium text-teal-800 underline">
              Trouver un médecin
            </Link>
          </p>
        ) : (
          <ul className={listStyle}>
            {data.upcoming.map((appointment) => (
              <Row key={appointment.id} appointment={appointment} {...rowProps} />
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="history-title" className="mt-10">
        <h2 id="history-title" className="text-lg font-semibold">
          Historique
        </h2>
        {data.history.length === 0 ? (
          <p className="mt-2 text-slate-600">Aucun rendez-vous passé.</p>
        ) : (
          <ul className={listStyle}>
            {data.history.map((appointment) => (
              <Row
                key={appointment.id}
                appointment={appointment}
                past
                {...rowProps}
              />
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

function Row({
  appointment,
  past = false,
  busyId,
  onCancel,
}: {
  appointment: Appointment;
  past?: boolean;
  busyId?: string;
  onCancel: (appointment: Appointment) => void;
}) {
  const { doctor, status, nextStatuses } = appointment;
  const start = new Date(appointment.startsAt);
  const end = new Date(appointment.endsAt);
  const name = `Dr ${doctor.firstName} ${doctor.lastName}`;

  return (
    <li className="flex flex-wrap items-center gap-x-5 gap-y-3 py-4">
      <div className="min-w-48 flex-1">
        <p className="font-medium">{name}</p>
        <p className="text-sm text-slate-600">{doctor.specialty.name}</p>
        <p className="text-slate-700 tabular-nums first-letter:uppercase">
          {dayFormat.format(start)}, {timeFormat.format(start)} à{" "}
          {timeFormat.format(end)}
        </p>
      </div>
      <span
        className={`rounded-full px-3 py-1 text-sm font-medium ${statusStyle[status] ?? "bg-slate-100 text-slate-800"}`}
      >
        {label(status, past)}
      </span>
      {nextStatuses.includes("cancelled") && (
        <button
          onClick={() => onCancel(appointment)}
          disabled={busyId !== undefined}
          aria-label={`Annuler : ${name}, ${dayFormat.format(start)} à ${timeFormat.format(start)}`}
          className={dangerButton}
        >
          {busyId === appointment.id ? "Annulation…" : "Annuler"}
        </button>
      )}
    </li>
  );
}

const listStyle = "mt-3 divide-y divide-slate-200 border-y border-slate-200";
const button =
  "rounded-lg px-3 py-2 text-sm font-medium disabled:opacity-50 border";
const secondaryButton = `${button} border-slate-300 hover:bg-slate-50`;
const dangerButton = `${button} border-slate-300 text-red-800 hover:bg-red-50`;
```

- [ ] **Step 3: The page**

Create `apps/web/src/app/patient/appointments/page.tsx`:

```tsx
import type { Metadata } from "next";
import { RequireAuth } from "@/components/require-auth";
import { PatientAppointments } from "./patient-appointments";

export const metadata: Metadata = { title: "Mes rendez-vous | CareLink" };

export default function PatientAppointmentsPage() {
  return (
    <RequireAuth roles={["patient"]}>
      <main lang="fr" className="flex-1 bg-white text-slate-900">
        <div className="mx-auto max-w-3xl px-5 py-10">
          <h1 className="text-3xl font-semibold tracking-tight">
            Mes rendez-vous
          </h1>
          <PatientAppointments />
        </div>
      </main>
    </RequireAuth>
  );
}
```

- [ ] **Step 4: Build and lint**

Run: `npm run build -w web && npm run lint -w web`
Expected: both pass; `/patient/appointments` is in the route list.

- [ ] **Step 5: Commit**

```bash
git add apps/web/src/lib/types.ts apps/web/src/app/patient
git commit -m "feat(patient-dashboard): my appointments page with cancel

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 4: Links to the page

**Files:**
- Modify: `apps/web/src/components/site-header.tsx`
- Modify: `apps/web/src/app/doctors/[id]/free-slots.tsx`

- [ ] **Step 1: Header**

In `apps/web/src/components/site-header.tsx`, inside `{user ? (<>`, before the link to `/account`, add:

```tsx
                {user.roles.includes('patient') && (
                  <Link href="/patient/appointments" className="hover:underline">
                    Mes rendez-vous
                  </Link>
                )}
```

- [ ] **Step 2: After a booking**

Since PR #10, the message paragraph (`role="status"`, `ref={status}`) is always on the page and empty until a booking is sent, so screen readers announce it. Keep that paragraph; add the link only when there is a message.

In `apps/web/src/app/doctors/[id]/free-slots.tsx`, add `import Link from "next/link";` to the imports, and replace `{notice}` inside that paragraph with:

```tsx
        {notice}
        {notice && (
          <>
            {" "}
            <Link href="/patient/appointments" className={link}>
              Voir mes rendez-vous
            </Link>
          </>
        )}
```

and add `link` to the names imported from `@/lib/doctor-theme`.

- [ ] **Step 3: Build and lint**

Run: `npm run build -w web && npm run lint -w web` → Expected: both pass.

- [ ] **Step 4: Commit**

```bash
git add apps/web/src/components/site-header.tsx "apps/web/src/app/doctors/[id]/free-slots.tsx"
git commit -m "feat(patient-dashboard): link my appointments from the header and after booking

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 5: Manual check in the browser (with Youssef)

- [ ] **Step 1:** Start `npm run dev:api` and `npm run dev:web` in the background; wait until `http://localhost:4000/api/cities` and `http://localhost:3000` answer.
- [ ] **Step 2:** Youssef checks, logged in as `sami@carelink.test` / `CareLink123!`:
  1. The header shows "Mes rendez-vous"; it opens `/patient/appointments`.
  2. The requests from the booking check are under "À venir", with "En attente de confirmation" and "Annuler".
  3. "Annuler", then "Annuler" in the dialog (refuse it): nothing changes.
  4. "Annuler", then OK: the row moves to "Historique" as "Annulé".
  5. Book a new slot on Amira's page: the green message has "Voir mes rendez-vous", which leads to the page with the new request.
  6. Logged in as `dr.amira@carelink.test`: no "Mes rendez-vous" header link; `/patient/appointments` doesn't show the list.
  7. With the API stopped (Claude stops it when Youssef says so): reloading the page shows the error and "Réessayer".
- [ ] **Step 3:** Stop the servers you started by process id. On Windows, also stop the `node` processes listening on ports 4000 and 3000.

---

### Task 6: Documentation

Append to each file.

- [ ] **Step 1:** `documentation/03-functional-requirements.md`:

```markdown

## Patient dashboard

| # | Requirement |
|---|---|
| PD-1 | A logged-in patient sees their appointments that are still active and not ended (pending, confirmed, checked in, in progress), soonest first. |
| PD-2 | They also see a history of the others (ended, cancelled, absent, requests nobody answered), newest first, the last 20. |
| PD-3 | They can cancel an appointment when the state machine allows it (a request at any time, a confirmed appointment before it starts), after confirming the choice. |
| PD-4 | Nobody sees another patient's appointments. |
```

- [ ] **Step 2:** `documentation/09-api-specification.md`:

```markdown

## Patient dashboard

`GET /patients/me/appointments`. Logged-in patient only. No query parameters (an unknown one is refused).

**Answer (200):** `{ upcoming, history }`, two lists of appointments in the usual shape (see Appointments), with the patient's `nextStatuses`.
- `upcoming`: status `pending`, `confirmed`, `checked_in` or `in_progress`, and not ended yet. Soonest first.
- `history`: all the others. Newest first, at most 20.

A user with the `patient` role but no patient profile gets two empty lists. Cancelling uses `PATCH /appointments/:id/status` with `{ "status": "cancelled" }`.

| Error | When |
|---|---|
| 400 | Unknown query parameter |
| 401 | Not logged in |
| 403 | Not a patient |
```

- [ ] **Step 3:** `documentation/11-ui-ux.md`:

```markdown

## Patient dashboard

`/patient/appointments` ("Mes rendez-vous", patients only), linked from the header and from the message after a booking.

| Part | Content |
|---|---|
| À venir | Doctor, specialty, day and time, status ("En attente de confirmation", "Confirmé", "Arrivé", "En consultation"), and "Annuler" when it's allowed. Empty: "Aucun rendez-vous à venir." with a link "Trouver un médecin" |
| Historique | The same rows, with "Terminé", "Annulé", "Absent", "Reporté", or "Sans réponse" for a request nobody answered. Empty: "Aucun rendez-vous passé." |

States: loading, load failed (with "Réessayer"), cancel asks first ("Ce choix est définitif."), cancelling ("Annulation…"), cancel failed (session expired; "Ce rendez-vous vient de changer. La liste est à jour."; service down).
```

- [ ] **Step 4:** `documentation/13-decision-log.md`, rows added to the table:

```markdown
| 2026-12-17 | One label, "Annulé", for every cancelled appointment on the patient's page | The database keeps only the status, not who cancelled or why; the notification gives the reason. No migration |
| 2026-12-17 | The patient's page has two lists: upcoming, and the last 20 others | Enough for a patient and the demo; no paging |
| 2026-12-17 | `GET /patients/me/appointments` mirrors `GET /doctors/me/dashboard` | The server decides the split, so the page stays simple |
```

- [ ] **Step 5: Commit**

```bash
git add documentation/03-functional-requirements.md documentation/09-api-specification.md documentation/11-ui-ux.md documentation/13-decision-log.md
git commit -m "docs: document the patient dashboard

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 7: Handoff and pull request

- [ ] **Step 1: `CLAUDE.md`**
  - Plan table: `feature/booking` → `done`, `feature/doctor-dashboard` → `done`, `feature/patient-dashboard` → `in review`.
  - NEXT TASKS, Youssef: wait for the review of the patient dashboard; next `feature/admin` (verify doctors, manage users).
  - NEXT TASKS, Oumayma: review the patient dashboard PR. Remove her done items (booking review, doctor dashboard).
  - Blockers / requests: the item about closing the other pending requests is done (in PR #8); remove it.
  - Session log entry (newest first): date, Youssef, `feature/patient-dashboard`: what was done, where it stopped, next step.
- [ ] **Step 2: Final checks**

Run: `npm run build && npm test && npm run lint && npm run test:e2e -w api`
Expected: all pass. Then `git checkout -- apps/api/tsconfig.build.tsbuildinfo` and commit:

```bash
git add CLAUDE.md
git commit -m "docs: hand off the patient dashboard in CLAUDE.md

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

- [ ] **Step 3: Ask Youssef before pushing.** Only with his go-ahead:

```bash
git push -u origin feature/patient-dashboard
gh pr create --base main --head feature/patient-dashboard --reviewer oumaymabentaher \
  --title "feat: patient dashboard (my appointments, cancel)" --body-file <body file>
```

The body says what it does, how it was tested, and ends with `🤖 Generated with [Claude Code](https://claude.com/claude-code)`.
