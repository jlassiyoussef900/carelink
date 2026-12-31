import Link from "next/link";
import { Icon } from "@/components/icons";
import {
  card,
  cardTitle,
  link,
  muted,
  primaryButton,
  title,
  warm,
} from "@/lib/doctor-theme";
import type { PatientAppointments } from "@/lib/types";
import { statusBadge, statusText } from "../appointments/status";
import { SectionState } from "./section-state";

const timeZone = "Africa/Tunis";
const dayFormat = new Intl.DateTimeFormat("fr-FR", { timeZone, day: "numeric" });
const monthFormat = new Intl.DateTimeFormat("fr-FR", { timeZone, month: "long" });
const weekdayFormat = new Intl.DateTimeFormat("fr-FR", { timeZone, weekday: "long" });
const timeFormat = new Intl.DateTimeFormat("fr-FR", {
  timeZone,
  hour: "2-digit",
  minute: "2-digit",
});
/** YYYY-MM-DD in Tunis. */
const dateFormat = new Intl.DateTimeFormat("en-CA", { timeZone });

/** Calendar days between two moments, in Tunis. */
const daysUntil = (date: Date, now: Date) =>
  (Date.parse(dateFormat.format(date)) - Date.parse(dateFormat.format(now))) /
  86_400_000;

function soon(days: number) {
  if (days <= 0) return "Aujourd’hui";
  return days === 1 ? "Demain" : `Dans ${days} jours`;
}

export function NextAppointment({
  data,
  failed,
  reload,
  now,
}: {
  data?: PatientAppointments;
  failed: boolean;
  reload: () => void;
  now: Date;
}) {
  const next = data?.upcoming[0];
  const others = (data?.upcoming.length ?? 0) - 1;
  return (
    <section aria-labelledby="next-title" className={card}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="next-title" className={cardTitle}>
          Prochain rendez-vous
        </h2>
        {next && (
          <Link href="/patient/appointments" className={link}>
            {next.canReschedule || next.nextStatuses.includes("cancelled")
              ? "Déplacer ou annuler"
              : "Voir mes rendez-vous"}
          </Link>
        )}
      </div>
      {!data ? (
        <SectionState failed={failed} reload={reload} />
      ) : next ? (
        <>
          <Ticket appointment={next} now={now} />
          {others > 0 && (
            <p className={`mt-4 ${muted}`}>
              {others === 1
                ? "1 autre rendez-vous est prévu ensuite."
                : `${others} autres rendez-vous sont prévus ensuite.`}
            </p>
          )}
        </>
      ) : (
        <div className="mt-5 flex flex-wrap items-center gap-5">
          <span className="grid size-20 place-items-center rounded-3xl bg-[#E8F1EA] text-[#0B6E4F]">
            <Icon name="calendar" className="size-10" />
          </span>
          <div className="min-w-48 flex-1">
            <p className="text-lg">Aucun rendez-vous prévu.</p>
            <Link href="/doctors" className={`${primaryButton} mt-3`}>
              Trouver un médecin
            </Link>
          </div>
        </div>
      )}
    </section>
  );
}

/** A paper ticket: the day on the stub, the visit next to it. */
function Ticket({
  appointment,
  now,
}: {
  appointment: PatientAppointments["upcoming"][number];
  now: Date;
}) {
  const { doctor, status, pendingMove } = appointment;
  const start = new Date(appointment.startsAt);
  const days = daysUntil(start, now);
  const notch =
    "absolute -left-3 size-6 rounded-full bg-white sm:left-[calc(9rem-0.75rem)]";
  return (
    <div className="relative mt-5 grid overflow-hidden rounded-3xl bg-[#E8F1EA] sm:grid-cols-[9rem_1fr]">
      <p
        className={`flex items-center gap-3 px-5 py-4 sm:flex-col sm:justify-center sm:gap-0 sm:py-6 ${days <= 0 ? warm : "bg-[#08513A] text-white"}`}
      >
        <span className="first-letter:uppercase">
          {weekdayFormat.format(start)}
        </span>{" "}
        <span className={`${title} text-4xl leading-none sm:my-1 sm:text-6xl`}>
          {dayFormat.format(start)}
        </span>{" "}
        <span>{monthFormat.format(start)}</span>
      </p>
      <span aria-hidden="true" className={`${notch} -top-3 hidden sm:block`} />
      <span aria-hidden="true" className={`${notch} -bottom-3 hidden sm:block`} />
      <div className="p-5 sm:pl-8">
        <p className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <span className={`${title} text-3xl tabular-nums`}>
            {timeFormat.format(start)}
          </span>
          <span className="font-semibold">{soon(days)}</span>
        </p>
        <p className="mt-2 text-lg font-semibold">
          Dr {doctor.firstName} {doctor.lastName}
        </p>
        <p className={muted}>{doctor.specialty.name}</p>
        <p className="mt-4">
          <span className={`inline-block border border-current ${statusBadge(status)}`}>
            {statusText[status]}
          </span>
        </p>
        {pendingMove && (
          <p className={`mt-3 ${muted}`}>
            Vous avez demandé à le déplacer : il reste prévu jusqu’à la réponse.
          </p>
        )}
      </div>
    </div>
  );
}
