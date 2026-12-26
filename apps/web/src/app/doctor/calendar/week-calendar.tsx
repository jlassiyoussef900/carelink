"use client";

import Link from "next/link";
import { useState } from "react";
import { LoadProblem } from "@/components/load-problem";
import { card, link, muted, secondaryButton } from "@/lib/doctor-theme";
import type { AppointmentStatus, CalendarWeek } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { dayText, timeText, today } from "./dates";

const statusText: Record<AppointmentStatus, string> = {
  pending: "Demande",
  confirmed: "Confirmé",
  checked_in: "Arrivé",
  in_progress: "En consultation",
  completed: "Terminé",
  cancelled: "Annulé",
  no_show: "Absent",
  rescheduled: "Déplacé",
};

export function WeekCalendar() {
  const [week, setWeek] = useState(today);
  const calendar = useApi<CalendarWeek>(`/doctors/me/calendar?week=${week}`);
  const data = calendar.data;
  const now = today();

  return (
    <section aria-labelledby="week-title" className="mt-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="week-title" className="text-2xl font-semibold">
          {data ? `Semaine du ${dayText(data.weekStart, true)}` : "Semaine"}
        </h2>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={secondaryButton}
            disabled={!data}
            onClick={() => data && setWeek(data.previousWeek)}
          >
            Semaine précédente
          </button>
          <button
            type="button"
            className={secondaryButton}
            onClick={() => setWeek(today())}
          >
            Cette semaine
          </button>
          <button
            type="button"
            className={secondaryButton}
            disabled={!data}
            onClick={() => data && setWeek(data.nextWeek)}
          >
            Semaine suivante
          </button>
        </div>
      </div>

      {calendar.failed ? (
        <LoadProblem onRetry={calendar.reload} />
      ) : !data ? (
        <p role="status" className="mt-6">
          Chargement…
        </p>
      ) : (
        <ol className="mt-6 grid gap-3 lg:grid-cols-7">
          {data.days.map((day) => (
            <li
              key={day.date}
              aria-current={day.date === now ? "date" : undefined}
              className={`${card} min-w-0 p-4! aria-[current=date]:border-[#08513A] aria-[current=date]:border-2`}
            >
              <h3 className="font-semibold first-letter:uppercase">
                {dayText(day.date)}
                {day.date === now && (
                  <span className="block text-sm font-normal">
                    (aujourd’hui)
                  </span>
                )}
              </h3>
              {day.dayOff ? (
                <p className="mt-2 rounded-lg bg-[#FDEDC0] px-2 py-1 text-sm text-[#5C4300]">
                  Congé{day.dayOff.reason && ` : ${day.dayOff.reason}`}
                </p>
              ) : day.hours.length > 0 ? (
                <p className={`mt-1 text-sm ${muted}`}>
                  {day.hours.map((h) => `${h.start}–${h.end}`).join(", ")}
                </p>
              ) : (
                <p className={`mt-1 text-sm ${muted}`}>Pas de consultation</p>
              )}
              {day.appointments.length > 0 && (
                <ul className="mt-3 grid gap-2">
                  {day.appointments.map((appointment) => {
                    const patient = `${appointment.patient.firstName} ${appointment.patient.lastName}`;
                    return (
                      <li
                        key={appointment.id}
                        className="rounded-lg bg-[#F6F5F1] p-2 text-sm"
                      >
                        <p className="font-semibold">
                          {timeText(appointment.startsAt)} · {patient}
                        </p>
                        <p className={muted}>
                          {statusText[appointment.status]}
                        </p>
                        {appointment.canWriteNote && (
                          <Link
                            href={`/doctor/notes/${appointment.id}`}
                            className={`${link} inline-flex min-h-11 items-center`}
                          >
                            {appointment.hasNote
                              ? "Voir la note"
                              : "Écrire une note"}
                            <span className="sr-only"> de {patient}</span>
                          </Link>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
