"use client";

import Link from "next/link";
import { useState } from "react";
import { dayText, timeText, today } from "@/app/doctor/calendar/dates";
import { LoadProblem } from "@/components/load-problem";
import {
  card,
  link,
  muted,
  secondaryButton,
  waitNotice,
} from "@/lib/doctor-theme";
import type {
  AppointmentStatus,
  SecretaryDoctor,
  SecretaryWeek,
} from "@/lib/types";
import { useApi } from "@/lib/use-api";

const statusText: Record<AppointmentStatus, string> = {
  pending: "Demande à confirmer",
  confirmed: "Confirmé",
  checked_in: "Arrivé",
  in_progress: "En consultation",
  completed: "Terminé",
  cancelled: "Annulé",
  no_show: "Absent",
  rescheduled: "Déplacé",
};

const doctorName = ({ firstName, lastName }: SecretaryDoctor) =>
  `Dr ${firstName} ${lastName}`;

export function mondayOf(day: string): string {
  const d = new Date(day + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}

/** The week of all the doctors, day by day, one block per doctor. */
export function CabinetWeek() {
  const [week, setWeek] = useState(today);
  const [hidden, setHidden] = useState<string[]>([]);
  const calendar = useApi<SecretaryWeek>(`/secretary/calendar?week=${week}`);
  const data = calendar.data;
  const loading = !data || data.weekStart !== mondayOf(week);
  const now = today();

  if (calendar.failed) return <LoadProblem onRetry={calendar.reload} />;
  if (!loading && data && data.doctors.length === 0) {
    return (
      <p className={`mt-6 ${waitNotice}`}>
        Aucun médecin ne vous a encore ajouté. Donnez-lui l’adresse e-mail de
        votre compte : il l’ajoute dans « Mes secrétaires ».
      </p>
    );
  }
  const shown = data?.doctors.filter(({ id }) => !hidden.includes(id)) ?? [];

  return (
    <section aria-labelledby="week-title" className="mt-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="week-title" className="text-2xl font-semibold">
          {loading ? "Semaine" : `Semaine du ${dayText(data.weekStart, true)}`}
        </h2>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={secondaryButton}
            disabled={loading}
            onClick={() => data && setWeek(data.previousWeek)}
          >
            Semaine précédente
          </button>
          <button
            type="button"
            className={secondaryButton}
            disabled={loading}
            onClick={() => setWeek(today())}
          >
            Cette semaine
          </button>
          <button
            type="button"
            className={secondaryButton}
            disabled={loading}
            onClick={() => data && setWeek(data.nextWeek)}
          >
            Semaine suivante
          </button>
        </div>
      </div>

      {!loading && data && data.doctors.length > 1 && (
        <fieldset className="mt-5">
          <legend className="font-semibold">Médecins affichés</legend>
          <div className="mt-1 flex flex-wrap gap-x-5">
            {data.doctors.map((doctor) => (
              <label
                key={doctor.id}
                className="inline-flex min-h-11 items-center gap-2"
              >
                <input
                  type="checkbox"
                  className="size-5 accent-[#0F766E]"
                  checked={!hidden.includes(doctor.id)}
                  onChange={(event) =>
                    setHidden((before) =>
                      event.target.checked
                        ? before.filter((id) => id !== doctor.id)
                        : [...before, doctor.id],
                    )
                  }
                />
                <span>
                  {doctorName(doctor)}{" "}
                  <span className={muted}>({doctor.specialty.name})</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      {loading ? (
        <p role="status" className="mt-6">
          Chargement…
        </p>
      ) : shown.length === 0 ? (
        <p className={`mt-6 ${muted}`}>
          Cochez au moins un médecin pour voir sa semaine.
        </p>
      ) : (
        <ol className="mt-6 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {data.days.map((day) => (
            <li
              key={day.date}
              aria-current={day.date === now ? "date" : undefined}
              className={`${card} min-w-0 p-4! aria-[current=date]:border-[#0B5750] aria-[current=date]:border-2`}
            >
              <h3 className="font-semibold first-letter:uppercase">
                {dayText(day.date)}
                {day.date === now && (
                  <span className="font-normal"> (aujourd’hui)</span>
                )}
              </h3>
              <ul className="mt-2 grid gap-3">
                {shown.map((doctor) => {
                  const plan = day.doctors.find(
                    ({ doctorId }) => doctorId === doctor.id,
                  );
                  const appointments = day.appointments.filter(
                    ({ doctorId }) => doctorId === doctor.id,
                  );
                  return (
                    <li
                      key={doctor.id}
                      className="border-t border-[#DCEBE8] pt-2"
                    >
                      <p className="font-semibold">{doctorName(doctor)}</p>
                      {plan?.dayOff ? (
                        <p className="mt-1 rounded-lg bg-[#FDEDC0] px-2 py-1 text-sm text-[#5C4300]">
                          Congé
                        </p>
                      ) : plan && plan.hours.length > 0 ? (
                        <p className={`text-sm ${muted}`}>
                          {plan.hours
                            .map((h) => `${h.start}–${h.end}`)
                            .join(", ")}
                        </p>
                      ) : (
                        <p className={`text-sm ${muted}`}>
                          Pas de consultation
                        </p>
                      )}
                      {appointments.length > 0 && (
                        <ul className="mt-2 grid gap-2">
                          {appointments.map((appointment) => (
                            <li
                              key={appointment.id}
                              className="rounded-lg bg-[#F4FAF8] p-2 text-sm"
                            >
                              <p className="font-semibold">
                                {timeText(appointment.startsAt)} ·{" "}
                                {appointment.patient.firstName}{" "}
                                {appointment.patient.lastName}
                              </p>
                              <p className={muted}>
                                {statusText[appointment.status]}
                              </p>
                            </li>
                          ))}
                        </ul>
                      )}
                    </li>
                  );
                })}
              </ul>
            </li>
          ))}
        </ol>
      )}
      <p className="mt-6">
        <Link
          href="/secretary"
          className={`${link} inline-flex min-h-11 items-center`}
        >
          Aller à l’accueil du cabinet
        </Link>
      </p>
    </section>
  );
}
