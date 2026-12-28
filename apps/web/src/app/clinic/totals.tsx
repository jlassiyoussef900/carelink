"use client";

import { LoadProblem } from "@/components/load-problem";
import { card, cardTitle, muted } from "@/lib/doctor-theme";
import type { ClinicTotals } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { dayText } from "../patient/documents/labels";

const columns = [
  ["confirmed", "Confirmés"],
  ["completed", "Terminés"],
  ["cancelled", "Annulés"],
  ["missed", "Absences"],
] as const;

export function Totals({ clinicId }: { clinicId: string }) {
  const { data, failed, reload } = useApi<ClinicTotals>(
    `/clinics/${clinicId}/totals`,
  );
  return (
    <section aria-labelledby="totals-title" className={card}>
      <h2 id="totals-title" className={cardTitle}>
        Rendez-vous de la semaine
      </h2>
      {failed ? (
        <LoadProblem onRetry={reload} />
      ) : !data ? (
        <p role="status" className="mt-3">
          Chargement…
        </p>
      ) : (
        <>
          <p className={`mt-1 ${muted}`}>
            Du {dayText(data.from)} au {dayText(data.to)}. Des totaux seulement
            : vous ne voyez ni les patients, ni les horaires.
          </p>
          {data.departments.length === 0 ? (
            <p className="mt-4">Ajoutez un service pour voir ses totaux.</p>
          ) : (
            <ul className="mt-4 divide-y divide-[#DCEBE8]">
              {data.departments.map((department) => (
                <li
                  key={department.id ?? "none"}
                  className="grid gap-3 py-4 md:grid-cols-[1fr_2fr] md:items-center"
                >
                  <h3 className="font-semibold">
                    {department.name ?? "Sans service"}
                  </h3>
                  <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {columns.map(([key, label]) => (
                      <div key={key}>
                        <dt className={`text-sm ${muted}`}>{label}</dt>
                        <dd className="text-xl font-semibold tabular-nums">
                          {department[key]}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
