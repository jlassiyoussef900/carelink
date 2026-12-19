"use client";

import { dangerButton, muted, secondaryButton } from "@/lib/doctor-theme";
import type { MedicalEntry } from "@/lib/types";
import { formatDay, kindLabel, severityLabel, sourceText } from "./entry-text";

const kindStyle: Record<MedicalEntry["kind"], string> = {
  condition: "bg-[#E6F5F1] text-[#0B5750]",
  allergy: "bg-red-50 text-red-900",
  vaccination: "bg-[#E8EEFB] text-[#203A75]",
  consultation: "bg-[#FDEDC0] text-[#5C4300]",
};

/** The timeline: newest first, as the API sends it. */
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
  return (
    <ol className="mt-4 divide-y divide-[#DCEBE8] border-t border-[#DCEBE8]">
      {entries.map((entry) => (
        <li key={entry.id} className="py-4">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded-full px-3 py-1 text-sm font-semibold ${kindStyle[entry.kind]}`}
            >
              {kindLabel[entry.kind]}
            </span>
            <span className={`tabular-nums ${muted}`}>
              {formatDay(entry.occurredOn)}
            </span>
          </div>
          <h3 className="mt-2 text-lg font-bold">{entry.title}</h3>
          <Facts entry={entry} />
          {entry.details && (
            <p className="mt-1 whitespace-pre-line">{entry.details}</p>
          )}
          <p className={`mt-2 text-sm ${muted}`}>
            {sourceText(entry, viewer)}
            {entry.corrected && " · Corrigé"}
          </p>
          {entry.canChange && (
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                onClick={() => onCorrect(entry)}
                aria-disabled={busyId !== undefined}
                aria-label={`Corriger : ${kindLabel[entry.kind]}, ${entry.title}`}
                className={secondaryButton}
              >
                Corriger
              </button>
              <button
                onClick={() => onRemove(entry)}
                aria-disabled={busyId !== undefined}
                aria-label={`Supprimer : ${kindLabel[entry.kind]}, ${entry.title}`}
                className={dangerButton}
              >
                {busyId === entry.id ? "Suppression…" : "Supprimer"}
              </button>
            </div>
          )}
        </li>
      ))}
    </ol>
  );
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
  return <p className={`mt-1 ${muted}`}>{facts.join(" · ")}</p>;
}
