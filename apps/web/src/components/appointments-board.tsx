"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons";
import { MoveAppointment, when } from "@/components/move-appointment";
import { NowCard } from "@/components/now-card";
import { api, ApiError } from "@/lib/api";
import {
  avatar,
  badNotice,
  card,
  cardTitle,
  dangerButton,
  goodNotice,
  initials,
  muted,
  primaryButton,
  secondaryButton,
  textButton,
  title,
  waitNotice,
} from "@/lib/doctor-theme";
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
  confirmed: "bg-[#ECEBE6] text-[#4A5753]",
  checked_in: "bg-[#FDEDC0] text-[#5C4300]",
  in_progress: "bg-[#0B6E4F] text-white",
  completed: "bg-[#D9EBDF] text-[#08513A]",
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

/** Said after a step worked, so that everyone knows it did. */
function doneText(
  { status: from, patient }: Appointment,
  to: AppointmentStatus,
) {
  const name = `${patient.firstName} ${patient.lastName}`;
  switch (to) {
    case "confirmed":
      return `Rendez-vous de ${name} confirmé.`;
    case "cancelled":
      return from === "pending"
        ? `Demande de ${name} refusée.`
        : `Rendez-vous de ${name} annulé.`;
    case "checked_in":
      return `${name} : patient arrivé.`;
    case "in_progress":
      return `Consultation de ${name} commencée.`;
    case "completed":
      return `Consultation de ${name} terminée.`;
    case "no_show":
      return `${name} : absence enregistrée.`;
    default:
      return `Rendez-vous de ${name} modifié.`;
  }
}

/** Requests that the API closes when this one is confirmed. */
function rivalsOf(request: Appointment, requests: Appointment[]) {
  const time = Date.parse;
  return requests.filter(
    (other) =>
      other.id !== request.id &&
      time(other.startsAt) < time(request.endsAt) &&
      time(other.endsAt) > time(request.startsAt),
  );
}

/** Said with "confirmé": these requests leave the list at the same moment. */
function closedText(rivals: Appointment[]): string {
  if (rivals.length === 0) return "";
  const names = new Intl.ListFormat("fr").format(
    rivals.map(({ patient }) => `${patient.firstName} ${patient.lastName}`),
  );
  return rivals.length === 1
    ? ` La demande de ${names} pour la même heure a été refusée, et le patient a été prévenu.`
    : ` Les demandes de ${names} pour la même heure ont été refusées, et les patients ont été prévenus.`;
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

/**
 * A doctor's day, waiting list and requests. The doctor and the secretary use
 * the same board: the API decides which buttons each of them gets.
 */
export function AppointmentsBoard({
  path,
  dayTitle: dayHeading,
}: {
  /** Where the API gives this board. */
  path: string;
  /** Title of the list when it shows today. */
  dayTitle: string;
}) {
  /** Undefined means today, also after midnight. */
  const [date, setDate] = useState<string>();
  /** `today`: it was loaded as today, whatever day is asked for now. */
  const [data, setData] = useState<DoctorDashboard & { today: boolean }>();
  const [loadFailed, setLoadFailed] = useState(false);
  const [busyId, setBusyId] = useState<string>();
  const [error, setError] = useState<string>();
  const [done, setDone] = useState("");
  /** The appointment whose move box is open. */
  const [movingId, setMovingId] = useState<string>();
  const requestsTitle = useRef<HTMLHeadingElement>(null);
  const dayTitle = useRef<HTMLHeadingElement>(null);
  const lastLoad = useRef(0);

  const load = useCallback(async () => {
    // Only the newest answer counts, whichever arrives first.
    const thisLoad = ++lastLoad.current;
    try {
      const loaded = await api<DoctorDashboard>(
        `${path}${date ? `?date=${date}` : ""}`,
      );
      if (thisLoad !== lastLoad.current) return;
      setData({ ...loaded, today: date === undefined });
      setLoadFailed(false);
    } catch {
      if (thisLoad === lastLoad.current) setLoadFailed(true);
    }
  }, [path, date]);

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
    if (busyId) return;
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
    const rivals =
      status === "confirmed" ? rivalsOf(appointment, data?.requests ?? []) : [];
    setBusyId(appointment.id);
    setError(undefined);
    setDone("");
    let worked = false;
    try {
      await api(`/appointments/${appointment.id}/status`, {
        method: "PATCH",
        body: { status },
      });
      worked = true;
    } catch (caught) {
      setError(explain(caught));
    }
    await load();
    setBusyId(undefined);
    if (worked) {
      setDone(doneText(appointment, status) + closedText(rivals));
      // The button that was pressed is gone: keep the keyboard in this list.
      const list = appointment.status === "pending" ? requestsTitle : dayTitle;
      list.current?.focus({ preventScroll: true });
    }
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
  const isToday = date === undefined;
  const changingDay = isToday ? !data.today : date !== data.date;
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
    dayTitle.current?.focus({ preventScroll: true });
    await load();
  }

  const actions = {
    busyId,
    movingId,
    onChange: change,
    onMove: startMove,
    onMoved: moved,
    onCloseMove: closeMove,
  };

  return (
    <>
      {loadFailed && (
        <p role="alert" className={`mt-6 ${waitNotice}`}>
          La page n’est plus à jour : le service ne répond pas.
        </p>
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

      {data.today && (
        <NowCard
          appointments={data.appointments}
          waiting={data.waiting}
          busy={busyId !== undefined}
          onNext={change}
        />
      )}
      {data.requests.length > 0 && (
        // On a phone the requests are far below the day.
        <p className="mt-4 lg:hidden">
          <a href="#requests-title" className={`${textButton} text-[#08513A]`}>
            {data.requests.length === 1
              ? "1 demande à traiter"
              : `${data.requests.length} demandes à traiter`}
          </a>
        </p>
      )}

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-5">
        <section
          aria-labelledby="day-title"
          className={`${card} lg:col-span-3`}
        >
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
            <div>
              <h2
                id="day-title"
                ref={dayTitle}
                tabIndex={-1}
                className={cardTitle}
              >
                {isToday ? dayHeading : "Rendez-vous"}
              </h2>
              <p
                aria-live="polite"
                className={`mt-1 text-lg first-letter:uppercase ${muted}`}
              >
                {dayFormat.format(new Date(`${data.date}T12:00:00Z`))}
              </p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => showDay(-1)}
                aria-label="Jour précédent"
                className={`${secondaryButton} px-3`}
              >
                <Icon name="chevron" className="size-5 rotate-90" />
              </button>
              <button
                onClick={() => setDate(undefined)}
                aria-disabled={isToday}
                className={secondaryButton}
              >
                Aujourd’hui
              </button>
              <button
                onClick={() => showDay(1)}
                aria-label="Jour suivant"
                className={`${secondaryButton} px-3`}
              >
                <Icon name="chevron" className="size-5 -rotate-90" />
              </button>
            </div>
          </div>
          {data.appointments.length === 0 ? (
            <p className={`mt-5 ${muted}`}>Aucun rendez-vous ce jour-là.</p>
          ) : (
            <ul className={`${listStyle} ${changingDay ? "opacity-50" : ""}`}>
              {data.appointments.map((appointment) => (
                <DayRow
                  key={appointment.id}
                  appointment={appointment}
                  {...actions}
                />
              ))}
            </ul>
          )}
        </section>

        <div className="grid min-w-0 gap-6 lg:col-span-2">
          <WaitingList waiting={data.waiting} />
          <section aria-labelledby="requests-title" className={card}>
            <h2
              id="requests-title"
              ref={requestsTitle}
              tabIndex={-1}
              className={`${cardTitle} flex items-center gap-3`}
            >
              Demandes <Count value={data.requests.length} />
            </h2>
            {data.requests.length === 0 ? (
              <p className={`mt-4 ${muted}`}>
                Tout est traité. Les nouvelles demandes arriveront ici.
              </p>
            ) : (
              <ul className={listStyle}>
                {data.requests.map((request) => (
                  <RequestRow
                    key={request.id}
                    appointment={request}
                    rivals={rivalsOf(request, data.requests).length}
                    {...actions}
                  />
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </>
  );
}

/** Only shows the order. The steps are in the day's list. */
function WaitingList({ waiting }: { waiting: Appointment[] }) {
  return (
    <section aria-labelledby="waiting-title" className={card}>
      <h2 id="waiting-title" className={`${cardTitle} flex items-center gap-3`}>
        Salle d’attente <Count value={waiting.length} />
      </h2>
      {waiting.length === 0 ? (
        <p className={`mt-4 ${muted}`}>Personne n’attend pour le moment.</p>
      ) : (
        <ol className={listStyle}>
          {waiting.map(({ id, patient, startsAt, checkedInAt }, index) => (
            <li key={id} className="flex items-center gap-3.5 py-3">
              <span
                aria-hidden="true"
                className={`${avatar} size-10 rounded-xl`}
              >
                {index + 1}
              </span>
              <div className="min-w-0">
                <p className="text-lg font-semibold">
                  {patient.firstName} {patient.lastName}
                </p>
                <p className={`tabular-nums ${muted}`}>
                  {checkedInAt &&
                    `Arrivé à ${timeFormat.format(new Date(checkedInAt))}, `}
                  rendez-vous à {timeFormat.format(new Date(startsAt))}
                </p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function Count({ value }: { value: number }) {
  return (
    <span className="grid h-8 min-w-8 place-items-center rounded-full bg-[#FBC94A] px-2 text-base tracking-normal text-[#3D2C00]">
      {value}
    </span>
  );
}

type RowProps = {
  appointment: Appointment;
  busyId?: string;
  onChange: (appointment: Appointment, status: AppointmentStatus) => void;
  movingId?: string;
  onMove: (appointment: Appointment) => void;
  onMoved: (message: string) => void;
  onCloseMove: () => void;
};

function DayRow(props: RowProps) {
  const { patient, status, startsAt, endsAt, pendingMove } = props.appointment;
  return (
    <li className="grid grid-cols-[3.75rem_1fr] gap-x-3 py-4 sm:grid-cols-[4.5rem_1fr]">
      <p className="tabular-nums">
        <span className={`${title} block text-xl text-[#08513A]`}>
          {timeFormat.format(new Date(startsAt))}
        </span>{" "}
        <span className={`text-sm ${muted}`}>
          à {timeFormat.format(new Date(endsAt))}
        </span>
      </p>
      <div className="min-w-0">
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
          <div className="min-w-0">
            <p className="text-lg font-semibold">
              {patient.firstName} {patient.lastName}
            </p>
            {pendingMove && (
              <p className={muted}>
                Le patient demande à le déplacer au {when(pendingMove.startsAt)}
                .
              </p>
            )}
          </div>
          {statusText[status] && (
            <span
              className={`rounded-full px-3.5 py-1.5 text-sm font-semibold ${statusStyle[status]}`}
            >
              {statusText[status]}
            </span>
          )}
        </div>
        <Actions {...props} />
      </div>
      {props.movingId === props.appointment.id && (
        <div className="col-span-2">
          <MoveAppointment
            appointment={props.appointment}
            byClinic
            onMoved={props.onMoved}
            onClose={props.onCloseMove}
          />
        </div>
      )}
    </li>
  );
}

function RequestRow({
  rivals,
  ...props
}: RowProps & {
  /** How many other requests ask for the same time. */
  rivals: number;
}) {
  const { patient, startsAt, endsAt, nextStatuses, movedFrom } =
    props.appointment;
  const start = new Date(startsAt);
  return (
    <li className="py-4">
      <div className="flex items-center gap-3.5">
        <span aria-hidden="true" className={`${avatar} size-12 rounded-2xl`}>
          {initials(patient.firstName, patient.lastName)}
        </span>
        <div className="min-w-0">
          <p className="text-lg font-semibold">
            {patient.firstName} {patient.lastName}
          </p>
          <p className={`tabular-nums first-letter:uppercase ${muted}`}>
            {dayFormat.format(start)}, {timeFormat.format(start)} à{" "}
            {timeFormat.format(new Date(endsAt))}
          </p>
        </div>
      </div>
      {movedFrom?.status === "confirmed" && (
        <p className={`mt-3 ${waitNotice}`}>
          Demande de déplacement du rendez-vous du {when(movedFrom.startsAt)}.
          Si vous la confirmez, l’ancienne heure est libérée.
        </p>
      )}
      {rivals > 0 && nextStatuses.includes("confirmed") && (
        <p className={`mt-3 ${waitNotice}`}>
          {rivals === 1
            ? "Une autre demande pour cette heure. Elle sera refusée si vous confirmez celle-ci."
            : `${rivals} autres demandes pour cette heure. Elles seront refusées si vous confirmez celle-ci.`}
        </p>
      )}
      <Actions {...props} wide />
    </li>
  );
}

function Actions({
  appointment,
  busyId,
  onChange,
  movingId,
  onMove,
  wide = false,
}: RowProps & { wide?: boolean }) {
  const { patient, status, nextStatuses, startsAt, canReschedule } =
    appointment;
  const showMove = canReschedule && movingId !== appointment.id;
  if (nextStatuses.length === 0 && !showMove) return null;
  const time = timeFormat.format(new Date(startsAt));
  /** In the day's list only the next step is a full button. */
  const look = (next: AppointmentStatus) => {
    const bad = needsConfirmation.includes(next);
    if (wide) return `${bad ? dangerButton : primaryButton} flex-1`;
    if (bad) return `${textButton} text-red-800`;
    return next === "checked_in" ? secondaryButton : primaryButton;
  };

  return (
    <div
      className={`flex flex-wrap items-center ${wide ? "mt-3.5 gap-2" : "mt-2 gap-x-5 gap-y-1"}`}
    >
      {nextStatuses.map((next) => (
        <button
          key={next}
          onClick={() => onChange(appointment, next)}
          // Not `disabled`, which would make the keyboard lose its place.
          aria-disabled={busyId !== undefined}
          aria-label={`${actionText(status, next)} : ${patient.firstName} ${patient.lastName}, ${time}`}
          className={look(next)}
        >
          {actionText(status, next)}
        </button>
      ))}
      {showMove && (
        <button
          id={`move-${appointment.id}`}
          onClick={() => onMove(appointment)}
          aria-disabled={busyId !== undefined}
          aria-label={`Déplacer : ${patient.firstName} ${patient.lastName}, ${time}`}
          className={
            wide ? `${secondaryButton} flex-1` : `${textButton} text-[#08513A]`
          }
        >
          Déplacer
        </button>
      )}
    </div>
  );
}

const listStyle = "mt-4 divide-y divide-[#E3E1D9] border-t border-[#E3E1D9]";
