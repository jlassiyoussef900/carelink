"use client";

import { Icon, type IconName } from "@/components/icons";
import { muted, title } from "@/lib/doctor-theme";
import type { MedicalEntry } from "@/lib/types";
import { formatDay, kindLabel, severityLabel, sourceText } from "./entry-text";

const kindStyle: Record<MedicalEntry["kind"], string> = {
  condition: "bg-[#E6F5F1] text-[#0B5750]",
  allergy: "bg-red-50 text-red-900",
  vaccination: "bg-[#E8EEFB] text-[#203A75]",
  consultation: "bg-[#FDEDC0] text-[#5C4300]",
};

const kindIcon: Record<MedicalEntry["kind"], IconName> = {
  condition: "record",
  allergy: "alert",
  vaccination: "vaccine",
  consultation: "document",
};

const action =
  "inline-flex min-h-11 items-center font-semibold underline underline-offset-4 hover:no-underline aria-disabled:cursor-not-allowed aria-disabled:opacity-60";

/** The entries of each year. They arrive newest first, and stay so. */
function byYear(entries: MedicalEntry[]): [string, MedicalEntry[]][] {
  const years = new Map<string, MedicalEntry[]>();
  for (const entry of entries) {
    const year = entry.occurredOn.slice(0, 4);
    years.set(year, [...(years.get(year) ?? []), entry]);
  }
  return [...years];
}

/** The timeline: a title for each year, then its entries along a line. */
export function EntryList({
  entries,
  viewer,
  busyId,
  onCorrect,
  onRemove,
}: {
  entries: MedicalEntry[];
  viewer: "patient" | "doctor";
  busyId?: string;
  onCorrect: (entry: MedicalEntry) => void;
  onRemove: (entry: MedicalEntry) => void;
}) {
  return byYear(entries).map(([year, ofYear]) => (
    <div key={year} className="mt-7">
      <h3
        id={`year-${year}`}
        className={`${title} text-3xl text-[#0B5750] tabular-nums`}
      >
        {year}
      </h3>
      <ol aria-labelledby={`year-${year}`} className="mt-4">
        {ofYear.map((entry) => (
          <li
            key={entry.id}
            className="relative flex gap-4 pb-7 last:pb-0 not-last:before:absolute not-last:before:top-11 not-last:before:bottom-0 not-last:before:left-[1.3125rem] not-last:before:w-0.5 not-last:before:bg-[#B9D6D0]"
          >
            <span
              className={`grid size-11 shrink-0 place-items-center rounded-full ${kindStyle[entry.kind]}`}
            >
              <Icon name={kindIcon[entry.kind]} />
            </span>
            <div className="min-w-0 flex-1">
              <p className={`flex flex-wrap gap-x-2 ${muted}`}>
                <span className="font-semibold">{kindLabel[entry.kind]}</span>
                <span className="tabular-nums">
                  {formatDay(entry.occurredOn)}
                </span>
              </p>
              <h4 className="text-lg font-bold wrap-break-word">
                {entry.title}
              </h4>
              <Facts entry={entry} />
              {entry.details && (
                <p className="mt-1 wrap-break-word whitespace-pre-line">
                  {entry.details}
                </p>
              )}
              <p className={`mt-1 text-sm ${muted}`}>
                {sourceText(entry, viewer)}
                {entry.corrected && " · Corrigé"}
              </p>
              {entry.canChange && (
                <div className="flex flex-wrap gap-x-5">
                  <button
                    onClick={() => onCorrect(entry)}
                    aria-disabled={busyId !== undefined}
                    aria-label={`Corriger : ${kindLabel[entry.kind]}, ${entry.title}`}
                    className={`${action} text-[#0B5750]`}
                  >
                    Corriger
                  </button>
                  <button
                    onClick={() => onRemove(entry)}
                    aria-disabled={busyId !== undefined}
                    aria-label={`Supprimer : ${kindLabel[entry.kind]}, ${entry.title}`}
                    className={`${action} text-red-800`}
                  >
                    {busyId === entry.id ? "Suppression…" : "Supprimer"}
                  </button>
                </div>
              )}
            </div>
          </li>
        ))}
      </ol>
    </div>
  ));
}

function Facts({ entry }: { entry: MedicalEntry }) {
  const facts = [
    entry.endedOn && `Terminé le ${formatDay(entry.endedOn)}`,
    entry.kind === "condition" && !entry.endedOn && "En cours",
    entry.reaction && `Réaction : ${entry.reaction}`,
    entry.severity && `Gravité : ${severityLabel[entry.severity]}`,
    entry.dose && `Dose : ${entry.dose}`,
    entry.followUpOn && `À revoir le ${formatDay(entry.followUpOn)}`,
  ].filter(Boolean);
  if (facts.length === 0) return null;
  return <p className={`wrap-break-word ${muted}`}>{facts.join(" · ")}</p>;
}
