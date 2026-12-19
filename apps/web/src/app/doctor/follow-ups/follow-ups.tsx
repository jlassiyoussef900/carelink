"use client";

import Link from "next/link";
import { LoadProblem } from "@/components/load-problem";
import { card, link, muted } from "@/lib/doctor-theme";
import type { DoctorPatient, FollowUp } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { dayText, momentDayText, today } from "../calendar/dates";

export function FollowUps() {
  const followUps = useApi<FollowUp[]>("/doctors/me/follow-ups");
  const patients = useApi<DoctorPatient[]>("/doctors/me/patient-list");
  const now = today();

  return (
    <>
      <section aria-labelledby="follow-ups-title" className="mt-8">
        <h2 id="follow-ups-title" className="text-2xl font-semibold">
          Suivis à faire
        </h2>
        {followUps.failed ? (
          <LoadProblem onRetry={followUps.reload} />
        ) : !followUps.data ? (
          <p role="status" className="mt-4">
            Chargement…
          </p>
        ) : followUps.data.length === 0 ? (
          <p className={`mt-4 ${card}`}>Aucun suivi à faire.</p>
        ) : (
          <ul className="mt-4 grid gap-3">
            {followUps.data.map((item) => {
              const patient = `${item.patient.firstName} ${item.patient.lastName}`;
              const late = item.followUpOn.slice(0, 10) < now;
              return (
                <li key={item.appointmentId} className={card}>
                  <h3 className="text-lg font-semibold">{patient}</h3>
                  <p className={late ? "font-semibold text-red-800" : muted}>
                    <span className="first-letter:uppercase inline-block">
                      {late ? "En retard : " : "Le "}
                      {dayText(item.followUpOn, true)}
                    </span>{" "}
                    · consultation du {momentDayText(item.consultationOn)}
                  </p>
                  <p className="mt-2 line-clamp-3 whitespace-pre-line">
                    {item.text}
                  </p>
                  <Link
                    href={`/doctor/notes/${item.appointmentId}`}
                    className={`${link} mt-1 inline-flex min-h-11 items-center`}
                  >
                    Ouvrir la note<span className="sr-only"> de {patient}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section aria-labelledby="patients-title" className="mt-10">
        <h2 id="patients-title" className="text-2xl font-semibold">
          Mes patients
        </h2>
        {patients.failed ? (
          <LoadProblem onRetry={patients.reload} />
        ) : !patients.data ? (
          <p className="mt-4">Chargement…</p>
        ) : patients.data.length === 0 ? (
          <p className={`mt-4 ${card}`}>Aucun patient pour l’instant.</p>
        ) : (
          <ul className="mt-4 grid gap-3">
            {patients.data.map((patient) => (
              <li key={patient.id} className={card}>
                <h3 className="text-lg font-semibold">
                  {patient.firstName} {patient.lastName}
                </h3>
                <p className={muted}>
                  {patient.consultations === 0
                    ? "Pas encore de consultation"
                    : `${patient.consultations} consultation${patient.consultations > 1 ? "s" : ""}, la dernière le ${momentDayText(patient.lastConsultation!)}`}
                </p>
                <p className={muted}>
                  {patient.nextAppointment
                    ? `Prochain rendez-vous : ${momentDayText(patient.nextAppointment)}`
                    : "Pas de rendez-vous prévu"}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
