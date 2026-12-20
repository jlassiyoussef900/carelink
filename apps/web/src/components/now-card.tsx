import { primaryButton, title, warm } from "@/lib/doctor-theme";
import type { Appointment } from "@/lib/types";

const timeFormat = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "Africa/Tunis",
  hour: "2-digit",
  minute: "2-digit",
});
const time = (iso: string) => timeFormat.format(new Date(iso));
const nameOf = ({ patient }: Appointment) =>
  `${patient.firstName} ${patient.lastName}`;

/** The one patient that matters now, and the step to take. Only for today. */
export function NowCard({
  appointments,
  waiting,
  busy,
  onNext,
}: {
  appointments: Appointment[];
  waiting: Appointment[];
  busy: boolean;
  onNext: (
    appointment: Appointment,
    status: "in_progress" | "completed",
  ) => void;
}) {
  const running = appointments.find(({ status }) => status === "in_progress");
  const next =
    waiting[0] ?? appointments.find(({ status }) => status === "confirmed");
  const shown = running ?? next;
  if (!shown) return null;

  const arrived = shown.status === "checked_in";
  const step = running ? "completed" : "in_progress";
  const look = running
    ? "bg-[#0B5750] text-white"
    : arrived
      ? warm
      : "bg-[#E6F5F1]";
  return (
    <section
      aria-labelledby="now-title"
      className={`mt-7 flex flex-wrap items-center justify-between gap-x-8 gap-y-5 rounded-3xl p-5 sm:p-7 ${look}`}
    >
      <div className="min-w-0">
        <h2 id="now-title" className="font-semibold">
          {running
            ? "En consultation"
            : arrived
              ? "Prochain patient, déjà là"
              : "Prochain rendez-vous"}
        </h2>
        <p
          className={`mt-1 ${title} text-3xl leading-tight wrap-break-word sm:text-4xl`}
        >
          {nameOf(shown)}
        </p>
        <p className="mt-2 text-lg tabular-nums">
          Rendez-vous de {time(shown.startsAt)}
          {running && next && `. Ensuite : ${nameOf(next)}`}
        </p>
      </div>
      {shown.nextStatuses.includes(step) && (
        <button
          onClick={() => onNext(shown, step)}
          aria-disabled={busy}
          className={
            running
              ? `${primaryButton} border-white! bg-white! text-[#0B5750]! hover:bg-[#E6F5F1]! focus-visible:outline-white!`
              : primaryButton
          }
        >
          {running ? "Terminer la consultation" : "Commencer la consultation"}
        </button>
      )}
    </section>
  );
}
