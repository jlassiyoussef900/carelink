"use client";

import Link from "next/link";
import { useState } from "react";
import { LoadProblem } from "@/components/load-problem";
import { card, cardTitle, field, link, muted, title } from "@/lib/doctor-theme";
import type { Role } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { DayChart, type DayCount } from "./day-chart";

type Insights = {
  now: {
    accounts: Partial<Record<Role, number>>;
    doctorsToVerify: number;
    pharmacies: number;
    labs: number;
    clinics: number;
  };
  appointments: {
    total: number;
    completed: number;
    cancelled: number;
    missed: number;
    other: number;
    byDay: DayCount[];
  };
  specialties: { name: string; count: number }[];
};

const number = new Intl.NumberFormat("fr-FR");
const percent = new Intl.NumberFormat("fr-FR", {
  style: "percent",
  maximumFractionDigits: 0,
});

export function Numbers() {
  const [days, setDays] = useState("30");
  return (
    <section aria-labelledby="numbers-title" className={card}>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 id="numbers-title" className={cardTitle}>
          Chiffres
        </h2>
        <label className="grid gap-1">
          <span className="font-semibold">Période des rendez-vous</span>
          <select
            value={days}
            onChange={(event) => setDays(event.target.value)}
            className={field}
          >
            <option value="7">7 derniers jours</option>
            <option value="30">30 derniers jours</option>
            <option value="90">90 derniers jours</option>
          </select>
        </label>
      </div>
      <NumbersOf key={days} days={days} />
    </section>
  );
}

function NumbersOf({ days }: { days: string }) {
  const { data, failed, reload } = useApi<Insights>(
    `/admin/insights?days=${days}`,
  );
  if (failed) return <LoadProblem onRetry={reload} />;
  if (!data)
    return (
      <p role="status" className="mt-6">
        Chargement…
      </p>
    );

  const { now, appointments, specialties } = data;
  const accounts = (role: Role) => now.accounts[role] ?? 0;
  const part = (count: number) =>
    appointments.total ? percent.format(count / appointments.total) : undefined;
  const most = specialties[0]?.count ?? 1;

  return (
    <>
      <p role="status" className="sr-only">
        {appointments.total} rendez-vous sur les {days} derniers jours.
      </p>
      <h3 className={`${title} mt-6 text-lg`}>Aujourd’hui sur CareLink</h3>
      <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-3 lg:grid-cols-4">
        <Figure label="Patients" value={accounts("patient")} />
        <Figure label="Médecins" value={accounts("doctor")} />
        <Figure label="Secrétaires" value={accounts("secretary")} />
        <Figure label="Pharmaciens" value={accounts("pharmacist")} />
        <Figure label="Pharmacies" value={now.pharmacies} />
        <Figure label="Laboratoires" value={now.labs} />
        <Figure label="Cliniques et hôpitaux" value={now.clinics} />
        <Figure label="Médecins à vérifier" value={now.doctorsToVerify} />
      </dl>
      {now.doctorsToVerify > 0 && (
        <p className="mt-3">
          <Link href="/admin" className={link}>
            Vérifier les médecins
          </Link>
        </p>
      )}

      <h3 className={`${title} mt-8 text-lg`}>
        Rendez-vous des {days} derniers jours
      </h3>
      {appointments.total === 0 ? (
        <p className={`mt-3 ${muted}`}>
          Aucun rendez-vous pendant cette période.
        </p>
      ) : (
        <>
          <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-3 lg:grid-cols-5">
            <Figure label="Total" value={appointments.total} />
            <Figure
              label="Terminés"
              value={appointments.completed}
              note={part(appointments.completed)}
            />
            <Figure
              label="Annulés"
              value={appointments.cancelled}
              note={part(appointments.cancelled)}
            />
            <Figure
              label="Absences"
              value={appointments.missed}
              note={part(appointments.missed)}
            />
            <Figure
              label="Autres"
              value={appointments.other}
              note={part(appointments.other)}
            />
          </dl>
          <DayChart days={appointments.byDay} />

          <h3 className={`${title} mt-8 text-lg`}>
            Spécialités les plus demandées
          </h3>
          <ol className="mt-3 grid max-w-2xl gap-3">
            {specialties.map(({ name, count }) => (
              <li key={name}>
                <span className="break-words">{name}</span>
                <span className="mt-1 flex items-center gap-2">
                  <span
                    aria-hidden
                    className="h-3 rounded-r bg-[#0F766E]"
                    style={{ width: `${(count / most) * 85}%` }}
                  />
                  <span className="font-semibold">
                    {number.format(count)}
                    <span className="sr-only"> rendez-vous</span>
                  </span>
                </span>
              </li>
            ))}
          </ol>
        </>
      )}
    </>
  );
}

function Figure({
  label,
  value,
  note,
}: {
  label: string;
  value: number;
  note?: string;
}) {
  return (
    <div className="flex flex-col">
      <dt className={muted}>{label}</dt>
      <dd>
        <span className="text-3xl font-bold">{number.format(value)}</span>
        {note && <span className={muted}> {note}</span>}
      </dd>
    </div>
  );
}
