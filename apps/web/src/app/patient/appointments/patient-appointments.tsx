"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { MoveAppointment, when } from "@/components/move-appointment";
import { usePatientApi, usePersonHref } from "@/lib/acting-for";
import { ApiError } from "@/lib/api";
import {
  badNotice,
  waitNotice,
  card,
  cardTitle,
  dangerButton,
  goodNotice,
  link,
  muted,
  secondaryButton,
} from "@/lib/doctor-theme";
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
  rescheduled: "Déplacé",
};

function label(status: AppointmentStatus, past: boolean): string {
  return past && status === "pending" ? "Sans réponse" : statusText[status];
}

const statusStyle: Partial<Record<AppointmentStatus, string>> = {
  pending: "bg-[#FDEDC0] text-[#5C4300]",
  confirmed: "bg-[#D8EFEA] text-[#0B5750]",
  no_show: "bg-red-50 text-red-900",
};

function explain(error: unknown): string {
  switch (error instanceof ApiError && error.status) {
    case 401:
      return "Votre session a expiré. Reconnectez-vous.";
    case 409:
      return "Ce rendez-vous vient de changer.";
    default:
      return "Le service ne répond pas. Réessayez dans un instant.";
  }
}

export function PatientAppointments() {
  const api = usePatientApi();
  const [data, setData] = useState<Lists>();
  const [loadFailed, setLoadFailed] = useState(false);
  const [busyId, setBusyId] = useState<string>();
  const [error, setError] = useState<string>();
  const [done, setDone] = useState("");
  /** The appointment whose move box is open. */
  const [movingId, setMovingId] = useState<string>();
  const upcomingTitle = useRef<HTMLHeadingElement>(null);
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
  }, [api]);

  useEffect(() => {
    // Outside the effect body, so no state is set while rendering.
    const first = setTimeout(load);
    return () => clearTimeout(first);
  }, [load]);

  async function cancel(appointment: Appointment) {
    if (busyId) return;
    const { doctor } = appointment;
    const start = new Date(appointment.startsAt);
    const when = `${dayFormat.format(start)} à ${timeFormat.format(start)}`;
    if (
      !window.confirm(
        `Annuler le rendez-vous avec Dr ${doctor.firstName} ${doctor.lastName}, ${when} ? Ce choix est définitif.`,
      )
    ) {
      return;
    }
    setBusyId(appointment.id);
    setError(undefined);
    setDone("");
    try {
      await api(`/appointments/${appointment.id}/status`, {
        method: "PATCH",
        body: { status: "cancelled" },
      });
      setDone(`Rendez-vous du ${when} annulé.`);
      // The pressed button is gone: keep the keyboard near the list.
      upcomingTitle.current?.focus({ preventScroll: true });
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

  function startMove(appointment: Appointment) {
    setError(undefined);
    setDone("");
    setMovingId(appointment.id);
  }

  function closeMove() {
    const id = movingId;
    setMovingId(undefined);
    // Back to the button that opened the box.
    setTimeout(() => document.getElementById(`move-${id}`)?.focus());
  }

  async function moved(message: string) {
    setMovingId(undefined);
    setDone(message);
    upcomingTitle.current?.focus({ preventScroll: true });
    await load();
  }

  const rowProps = {
    busyId,
    movingId,
    onCancel: cancel,
    onMove: startMove,
    onMoved: moved,
    onCloseMove: closeMove,
  };

  return (
    <>
      {loadFailed && (
        // The list below may be old: say so, instead of acting on it.
        <div role="alert" className={`mt-6 ${waitNotice}`}>
          <p>La page n’est plus à jour : le service ne répond pas.</p>
          <button onClick={load} className={`${secondaryButton} mt-3`}>
            Réessayer
          </button>
        </div>
      )}
      {error && (
        <p role="alert" className={`mt-6 ${badNotice}`}>
          {error}
        </p>
      )}
      {/* Always on the page: screen readers only announce changes inside it. */}
      <p role="status" className={done && `mt-6 ${goodNotice}`}>
        {done}
      </p>

      <section aria-labelledby="upcoming-title" className={`mt-6 ${card}`}>
        <h2
          id="upcoming-title"
          ref={upcomingTitle}
          tabIndex={-1}
          className={cardTitle}
        >
          À venir
        </h2>
        {data.upcoming.length === 0 ? (
          <p className={`mt-4 ${muted}`}>
            Aucun rendez-vous à venir.{" "}
            <Link href="/doctors" className={link}>
              Trouver un médecin
            </Link>
          </p>
        ) : (
          <ul className={listStyle}>
            {data.upcoming.map((appointment) => (
              <Row
                key={appointment.id}
                appointment={appointment}
                {...rowProps}
              />
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="history-title" className={`mt-6 ${card}`}>
        <h2 id="history-title" className={cardTitle}>
          Historique
        </h2>
        {data.history.length === 0 ? (
          <p className={`mt-4 ${muted}`}>Aucun rendez-vous passé.</p>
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
  movingId,
  onCancel,
  onMove,
  onMoved,
  onCloseMove,
}: {
  appointment: Appointment;
  past?: boolean;
  busyId?: string;
  movingId?: string;
  onCancel: (appointment: Appointment) => void;
  onMove: (appointment: Appointment) => void;
  onMoved: (message: string) => void;
  onCloseMove: () => void;
}) {
  const { doctor, status, nextStatuses, movedFrom, movedTo, pendingMove } =
    appointment;
  const moving = movingId === appointment.id;
  const personHref = usePersonHref();
  const start = new Date(appointment.startsAt);
  const end = new Date(appointment.endsAt);
  const name = `Dr ${doctor.firstName} ${doctor.lastName}`;

  return (
    <li className="flex flex-wrap items-center gap-x-5 gap-y-3 py-4">
      <div className="min-w-48 flex-1">
        <p className="font-semibold">{name}</p>
        <p className={muted}>{doctor.specialty.name}</p>
        <p className="tabular-nums first-letter:uppercase">
          {dayFormat.format(start)}, {timeFormat.format(start)} à{" "}
          {timeFormat.format(end)}
        </p>
        {status === "pending" && movedFrom?.status === "confirmed" && (
          <p className={`mt-1 ${muted}`}>
            Demande de déplacement. Votre rendez-vous du{" "}
            {when(movedFrom.startsAt)} reste prévu jusqu’à la réponse.
          </p>
        )}
        {pendingMove && (
          <p className={`mt-1 ${muted}`}>
            Déplacement demandé au {when(pendingMove.startsAt)}.
          </p>
        )}
        {status === "rescheduled" && movedTo && (
          <p className={`mt-1 ${muted}`}>
            Déplacé au {when(movedTo.startsAt)}.
          </p>
        )}
        {(status === "checked_in" || status === "in_progress") && (
          <p className="mt-1">
            <Link href={personHref("/patient/waiting-room")} className={link}>
              Voir la place dans la salle d’attente
            </Link>
          </p>
        )}
      </div>
      <span
        className={`rounded-full px-3.5 py-1.5 text-sm font-semibold ${statusStyle[status] ?? "bg-[#EAF0EF] text-[#2F4744]"}`}
      >
        {label(status, past)}
      </span>
      {nextStatuses.includes("cancelled") && (
        <button
          onClick={() => onCancel(appointment)}
          // Not `disabled`, which would make the keyboard lose its place.
          aria-disabled={busyId !== undefined}
          aria-label={`Annuler : ${name}, ${dayFormat.format(start)} à ${timeFormat.format(start)}`}
          className={dangerButton}
        >
          {busyId === appointment.id ? "Annulation…" : "Annuler"}
        </button>
      )}
      {appointment.canReschedule && !moving && (
        <button
          id={`move-${appointment.id}`}
          onClick={() => onMove(appointment)}
          aria-disabled={busyId !== undefined}
          aria-label={`Déplacer : ${name}, ${dayFormat.format(start)} à ${timeFormat.format(start)}`}
          className={secondaryButton}
        >
          Déplacer
        </button>
      )}
      {moving && (
        <MoveAppointment
          appointment={appointment}
          byClinic={false}
          onMoved={onMoved}
          onClose={onCloseMove}
        />
      )}
    </li>
  );
}

const listStyle = "mt-3 divide-y divide-[#DCEBE8]";
