"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { api, ApiError } from "@/lib/api";
import type {
  Appointment,
  AppointmentStatus,
  DoctorDashboard,
} from "@/lib/types";

const timeZone = "Africa/Tunis";
const REFRESH_MS = 60_000;

const dayFormat = new Intl.DateTimeFormat("fr-FR", {
  timeZone,
  weekday: "long",
  day: "numeric",
  month: "long",
});
const timeFormat = new Intl.DateTimeFormat("fr-FR", {
  timeZone,
  hour: "2-digit",
  minute: "2-digit",
});

/** Moves a YYYY-MM-DD date by whole days. */
function addDays(date: string, days: number): string {
  const moved = new Date(`${date}T12:00:00Z`);
  moved.setUTCDate(moved.getUTCDate() + days);
  return moved.toISOString().slice(0, 10);
}

const statusText: Partial<Record<AppointmentStatus, string>> = {
  confirmed: "Confirmé",
  checked_in: "Patient arrivé",
  in_progress: "En consultation",
  completed: "Terminé",
  no_show: "Absent",
};

const statusStyle: Partial<Record<AppointmentStatus, string>> = {
  confirmed: "bg-slate-100 text-slate-800",
  checked_in: "bg-amber-50 text-amber-900",
  in_progress: "bg-teal-700 text-white",
  completed: "bg-teal-50 text-teal-900",
  no_show: "bg-red-50 text-red-900",
};

function actionText(from: AppointmentStatus, to: AppointmentStatus): string {
  switch (to) {
    case "confirmed":
      return "Confirmer";
    case "cancelled":
      return from === "pending" ? "Refuser" : "Annuler";
    case "checked_in":
      return "Patient arrivé";
    case "in_progress":
      return "Commencer";
    case "completed":
      return "Terminer";
    case "no_show":
      return "Absent";
    default:
      return to;
  }
}

/** Requests that the API closes when this one is confirmed. */
function countRivals(request: Appointment, requests: Appointment[]): number {
  const time = Date.parse;
  return requests.filter(
    (other) =>
      other.id !== request.id &&
      time(other.startsAt) < time(request.endsAt) &&
      time(other.endsAt) > time(request.startsAt),
  ).length;
}

/** These can't be undone and are bad news for the patient, so ask first. */
const needsConfirmation: AppointmentStatus[] = ["cancelled", "no_show"];

function explain(error: unknown): string {
  switch (error instanceof ApiError && error.status) {
    case 401:
      return "Votre session a expiré. Reconnectez-vous.";
    case 409:
      return "Ce changement n’est pas possible : le rendez-vous vient de changer, ou vous en avez déjà un autre à cette heure.";
    default:
      return "Le service ne répond pas. Réessayez dans un instant.";
  }
}

export function Dashboard() {
  /** Undefined means today, also after midnight. */
  const [date, setDate] = useState<string>();
  const [data, setData] = useState<DoctorDashboard>();
  const [loadFailed, setLoadFailed] = useState(false);
  const [busyId, setBusyId] = useState<string>();
  const [error, setError] = useState<string>();
  const lastLoad = useRef(0);

  const load = useCallback(async () => {
    // Only the newest answer counts, whichever arrives first.
    const thisLoad = ++lastLoad.current;
    try {
      const loaded = await api<DoctorDashboard>(
        `/doctors/me/dashboard${date ? `?date=${date}` : ""}`,
      );
      if (thisLoad !== lastLoad.current) return;
      setData(loaded);
      setLoadFailed(false);
    } catch {
      if (thisLoad === lastLoad.current) setLoadFailed(true);
    }
  }, [date]);

  useEffect(() => {
    const first = setTimeout(load);
    // Brings in new requests, and buttons that depend on the time.
    const timer = setInterval(load, REFRESH_MS);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [load]);

  async function change(appointment: Appointment, status: AppointmentStatus) {
    const { patient } = appointment;
    const label = actionText(appointment.status, status);
    if (
      needsConfirmation.includes(status) &&
      !window.confirm(
        `${label} : rendez-vous de ${patient.firstName} ${patient.lastName} ? Ce choix est définitif.`,
      )
    ) {
      return;
    }
    setBusyId(appointment.id);
    setError(undefined);
    try {
      await api(`/appointments/${appointment.id}/status`, {
        method: "PATCH",
        body: { status },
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

  const showDay = (days: number) => setDate(addDays(data.date, days));
  const changingDay = date !== undefined && date !== data.date;
  const actions = { busyId, onChange: change };

  return (
    <>
      {loadFailed && (
        <p
          role="alert"
          className="mt-6 rounded-lg bg-amber-50 px-4 py-3 text-amber-900"
        >
          La page n’est plus à jour : le service ne répond pas.
        </p>
      )}
      {error && (
        <p
          role="alert"
          className="mt-6 rounded-lg bg-red-50 px-4 py-3 text-red-900"
        >
          {error}
        </p>
      )}

      <section aria-labelledby="requests-title" className="mt-8">
        <h2 id="requests-title" className="text-lg font-semibold">
          Demandes à traiter ({data.requests.length})
        </h2>
        {data.requests.length === 0 ? (
          <p className="mt-2 text-slate-600">Aucune demande en attente.</p>
        ) : (
          <ul className={listStyle}>
            {data.requests.map((request) => (
              <Row
                key={request.id}
                appointment={request}
                showDate
                rivals={countRivals(request, data.requests)}
                {...actions}
              />
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="day-title" className="mt-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2
            id="day-title"
            className="text-lg font-semibold first-letter:uppercase"
          >
            {dayFormat.format(new Date(`${data.date}T12:00:00Z`))}
          </h2>
          <div className="flex gap-2">
            <button onClick={() => showDay(-1)} className={secondaryButton}>
              Jour précédent
            </button>
            <button
              onClick={() => setDate(undefined)}
              disabled={date === undefined}
              className={secondaryButton}
            >
              Aujourd’hui
            </button>
            <button onClick={() => showDay(1)} className={secondaryButton}>
              Jour suivant
            </button>
          </div>
        </div>
        {data.appointments.length === 0 ? (
          <p className="mt-3 text-slate-600">Aucun rendez-vous ce jour-là.</p>
        ) : (
          <ul className={`${listStyle} ${changingDay ? "opacity-50" : ""}`}>
            {data.appointments.map((appointment) => (
              <Row key={appointment.id} appointment={appointment} {...actions} />
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

function Row({
  appointment,
  showDate = false,
  rivals = 0,
  busyId,
  onChange,
}: {
  appointment: Appointment;
  showDate?: boolean;
  /** How many other requests ask for the same time. */
  rivals?: number;
  busyId?: string;
  onChange: (appointment: Appointment, status: AppointmentStatus) => void;
}) {
  const { patient, status, nextStatuses } = appointment;
  const start = new Date(appointment.startsAt);
  const end = new Date(appointment.endsAt);
  const name = `${patient.firstName} ${patient.lastName}`;

  return (
    <li className="flex flex-wrap items-center gap-x-5 gap-y-3 py-4">
      <div className="min-w-48 flex-1">
        <p className="font-medium">{name}</p>
        <p className="text-slate-600 tabular-nums first-letter:uppercase">
          {showDate && `${dayFormat.format(start)}, `}
          {timeFormat.format(start)} à {timeFormat.format(end)}
        </p>
        {rivals > 0 && nextStatuses.includes("confirmed") && (
          <p className="mt-1 text-sm text-amber-900">
            {rivals === 1
              ? "Une autre demande pour cette heure. Elle sera annulée si vous confirmez celle-ci."
              : `${rivals} autres demandes pour cette heure. Elles seront annulées si vous confirmez celle-ci.`}
          </p>
        )}
      </div>
      {statusText[status] && (
        <span
          className={`rounded-full px-3 py-1 text-sm font-medium ${statusStyle[status]}`}
        >
          {statusText[status]}
        </span>
      )}
      {nextStatuses.length > 0 && (
        <div className="flex gap-2">
          {nextStatuses.map((next) => (
            <button
              key={next}
              onClick={() => onChange(appointment, next)}
              disabled={busyId !== undefined}
              aria-label={`${actionText(status, next)} : ${name}, ${timeFormat.format(start)}`}
              className={
                needsConfirmation.includes(next) ? dangerButton : primaryButton
              }
            >
              {actionText(status, next)}
            </button>
          ))}
        </div>
      )}
    </li>
  );
}

const listStyle = "mt-3 divide-y divide-slate-200 border-y border-slate-200";
const button =
  "rounded-lg px-3 py-2 text-sm font-medium disabled:opacity-50 border";
const primaryButton = `${button} border-teal-700 bg-teal-700 text-white hover:bg-teal-800`;
const secondaryButton = `${button} border-slate-300 hover:bg-slate-50`;
const dangerButton = `${button} border-slate-300 text-red-800 hover:bg-red-50`;
