"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/icons";
import { api, ApiError } from "@/lib/api";
import {
  badNotice,
  card,
  cardTitle,
  link,
  muted,
  secondaryButton,
  warm,
} from "@/lib/doctor-theme";
import type { Dose, Treatment, Treatments } from "@/lib/types";
import { SectionState } from "./section-state";

function explain(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 401) return "Votre session a expiré. Reconnectez-vous.";
    if (error.status === 404 || error.status === 409) {
      return "Ce traitement vient de changer. La liste est mise à jour.";
    }
  }
  return "La prise n’est pas enregistrée. Réessayez dans un instant.";
}

export function TodayDoses({
  data,
  setData,
  failed,
  reload,
}: {
  data?: Treatments;
  setData: (data: Treatments) => void;
  failed: boolean;
  reload: () => void;
}) {
  const [busy, setBusy] = useState<string>();
  const [error, setError] = useState<string>();
  const [done, setDone] = useState("");

  const doses = (data?.current ?? [])
    .flatMap((treatment) => treatment.doses.map((dose) => ({ treatment, dose })))
    .sort((a, b) => a.dose.scheduledAt.localeCompare(b.dose.scheduledAt));
  const taken = doses.filter(({ dose }) => dose.status === "taken").length;
  const runningOut = data?.current.filter((one) => one.runningOut) ?? [];

  async function mark(treatment: Treatment, dose: Dose) {
    if (busy || !data) return;
    const status = dose.status === "taken" ? null : "taken";
    setBusy(keyOf(treatment, dose));
    setError(undefined);
    setDone("");
    try {
      await api(`/treatments/${treatment.id}/intakes`, {
        method: "PUT",
        body: { scheduledAt: dose.scheduledAt, status },
      });
      // Shown at once; the reload then brings the units left.
      setData({
        ...data,
        current: data.current.map((one) =>
          one.id !== treatment.id
            ? one
            : {
                ...one,
                doses: one.doses.map((other) =>
                  other.scheduledAt === dose.scheduledAt
                    ? { ...other, status }
                    : other,
                ),
              },
        ),
      });
      setDone(
        `${treatment.name} de ${dose.time} : ${status ? "pris" : "choix retiré"}.`,
      );
    } catch (caught) {
      setError(explain(caught));
    }
    reload();
    setBusy(undefined);
  }

  return (
    <section aria-labelledby="doses-title" className={card}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="doses-title" className={cardTitle}>
          Médicaments du jour
        </h2>
        <Link href="/patient/treatments" className={link}>
          Voir mes traitements
        </Link>
      </div>
      {/* Always on the page: screen readers only announce changes inside it. */}
      <p role="status" className="sr-only">
        {done}
      </p>
      {error && (
        <p role="alert" className={`mt-4 ${badNotice}`}>
          {error}
        </p>
      )}
      {!data ? (
        <SectionState failed={failed} reload={reload} />
      ) : doses.length === 0 ? (
        <p className={`mt-3 ${muted}`}>Aucune prise prévue aujourd’hui.</p>
      ) : (
        <>
          <p className={`mt-1 ${muted}`}>
            {taken} sur {doses.length} {doses.length === 1 ? "prise" : "prises"}
          </p>
          <ol className="mt-5">
            {doses.map(({ treatment, dose }) => (
              <DoseStep
                key={keyOf(treatment, dose)}
                treatment={treatment}
                dose={dose}
                busy={busy === keyOf(treatment, dose)}
                onMark={() => mark(treatment, dose)}
              />
            ))}
          </ol>
        </>
      )}
      {runningOut.map((treatment) => (
        <p
          key={treatment.id}
          className={`mt-4 flex gap-3 rounded-2xl px-4 py-3 ${warm}`}
        >
          <Icon name="alert" />
          <span>
            <strong>{treatment.name}</strong> est bientôt fini.{" "}
            <Link
              href={
                treatment.medicine
                  ? `/medicines/${treatment.medicine.id}`
                  : "/patient/treatments"
              }
              className="font-semibold underline underline-offset-4 hover:no-underline"
            >
              {treatment.medicine ? "Voir où le trouver" : "Voir le traitement"}
            </Link>
          </span>
        </p>
      ))}
    </section>
  );
}

const keyOf = (treatment: Treatment, dose: Dose) =>
  `${treatment.id}-${dose.scheduledAt}`;

/** One step of the day's line. The colour is never the only sign. */
function DoseStep({
  treatment,
  dose,
  busy,
  onMark,
}: {
  treatment: Treatment;
  dose: Dose;
  busy: boolean;
  onMark: () => void;
}) {
  const taken = dose.status === "taken";
  const mark = taken
    ? "border-[#0F766E] bg-[#0F766E] text-white"
    : dose.status === "missed"
      ? "border-[#6F918B] bg-[#EAF0EF] text-[#2F4744]"
      : dose.due
        ? `border-[#C2532F] ${warm}`
        : "border-[#6F918B] bg-white text-[#2F524C]";
  const state = taken
    ? "Pris"
    : dose.status === "missed"
      ? "Oublié"
      : dose.due
        ? "À confirmer"
        : "Plus tard";
  return (
    <li className="group relative flex gap-4 pb-6 last:pb-0">
      <span
        aria-hidden="true"
        className="absolute top-9 bottom-0 left-[1.0625rem] w-0.5 bg-[#DCEBE8] group-last:hidden"
      />
      <span
        aria-hidden="true"
        className={`grid size-9 shrink-0 place-items-center rounded-full border-2 motion-safe:transition-colors motion-safe:duration-300 ${mark}`}
      >
        <Icon
          name={taken ? "check" : dose.status === "missed" ? "minus" : "clock"}
          className={`size-5 ${taken ? "motion-safe:animate-[pop_250ms_ease-out]" : ""}`}
        />
      </span>
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-4 gap-y-2">
        <p className="min-w-40 flex-1">
          <span className="font-semibold tabular-nums">{dose.time}</span>{" "}
          <span className="font-semibold">{treatment.name}</span>
          <span className={`block ${muted}`}>
            {treatment.dose} · {state}
          </span>
        </p>
        {dose.due && (
          // The same button before and after, so the keyboard keeps its place.
          <button
            onClick={onMark}
            aria-disabled={busy}
            aria-label={`${taken ? "Annuler la prise" : "J’ai pris"} : ${treatment.name} de ${dose.time}`}
            className={`${secondaryButton} min-h-11 px-4`}
          >
            {taken ? "Annuler" : "J’ai pris"}
          </button>
        )}
      </div>
    </li>
  );
}
