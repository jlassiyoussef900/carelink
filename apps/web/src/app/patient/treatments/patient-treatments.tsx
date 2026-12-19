"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { usePatientApi, usePerson } from "@/lib/acting-for";
import { ApiError } from "@/lib/api";
import {
  badNotice,
  card,
  cardTitle,
  dangerButton,
  goodNotice,
  link,
  muted,
  secondaryButton,
  waitNotice,
} from "@/lib/doctor-theme";
import type { Dose, IntakeStatus, Treatment, Treatments } from "@/lib/types";
import { StockBadge } from "../../medicines/stock-badge";
import { AddTreatment } from "./add-treatment";

const dayFormat = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "UTC",
  day: "numeric",
  month: "long",
  year: "numeric",
});
/** A YYYY-MM-DD date, read as it is written. */
export const formatDate = (date: string) =>
  dayFormat.format(new Date(`${date}T00:00:00Z`));

function explain(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 401)
      return "Votre session a expiré. Reconnectez-vous.";
    if (error.status === 409 || error.status === 404) {
      return "Ce traitement vient de changer. La liste est mise à jour.";
    }
    if (error.status === 400) return error.message;
  }
  return "Le service ne répond pas. Réessayez dans un instant.";
}

export function PatientTreatments() {
  const api = usePatientApi();
  // A caregiver marks doses; only the patient or a guardian changes the list.
  const canManage = usePerson()?.kind !== "caregiver";
  const [data, setData] = useState<Treatments>();
  const [loadFailed, setLoadFailed] = useState(false);
  const [busy, setBusy] = useState<string>();
  const [error, setError] = useState<string>();
  const [done, setDone] = useState("");
  const [adding, setAdding] = useState(false);
  const status = useRef<HTMLParagraphElement>(null);
  const listTitle = useRef<HTMLHeadingElement>(null);
  const lastLoad = useRef(0);

  const load = useCallback(async () => {
    const thisLoad = ++lastLoad.current;
    try {
      const loaded = await api<Treatments>("/treatments");
      if (thisLoad !== lastLoad.current) return;
      setData(loaded);
      setLoadFailed(false);
    } catch {
      if (thisLoad === lastLoad.current) setLoadFailed(true);
    }
  }, [api]);

  useEffect(() => {
    const first = setTimeout(load);
    // Doses become due during the day.
    const every = setInterval(load, 60_000);
    return () => {
      clearTimeout(first);
      clearInterval(every);
    };
  }, [load]);

  /** One change at a time. Shows the answer, or the error, then reloads. */
  async function change(key: string, run: () => Promise<string>) {
    if (busy) return;
    setBusy(key);
    setError(undefined);
    setDone("");
    try {
      setDone(await run());
    } catch (caught) {
      setError(explain(caught));
    }
    await load();
    setBusy(undefined);
  }

  function mark(treatment: Treatment, dose: Dose, choice: IntakeStatus) {
    // Pressing the chosen button again takes the choice back.
    const next = dose.status === choice ? null : choice;
    return change(`${treatment.id}-${dose.scheduledAt}`, async () => {
      await api(`/treatments/${treatment.id}/intakes`, {
        method: "PUT",
        body: { scheduledAt: dose.scheduledAt, status: next },
      });
      const what = `${treatment.name} de ${dose.time}`;
      if (next === "taken") return `${what} : pris.`;
      if (next === "missed") return `${what} : oublié.`;
      return `${what} : choix retiré.`;
    });
  }

  function stop(treatment: Treatment) {
    if (
      !window.confirm(
        `Arrêter ${treatment.name} ? Les rappels s’arrêtent. Faites-le seulement si votre médecin vous l’a dit.`,
      )
    ) {
      return;
    }
    return change(treatment.id, async () => {
      await api(`/treatments/${treatment.id}/stop`, { method: "POST" });
      listTitle.current?.focus({ preventScroll: true });
      return `${treatment.name} est arrêté.`;
    });
  }

  function refill(treatment: Treatment, unitsLeft: number) {
    return change(treatment.id, async () => {
      await api(`/treatments/${treatment.id}`, {
        method: "PATCH",
        body: { unitsLeft },
      });
      return `${treatment.name} : ${unitsLeft} unité${unitsLeft > 1 ? "s" : ""} en réserve.`;
    });
  }

  async function added(treatment: Treatment) {
    setAdding(false);
    setError(undefined);
    setDone(`${treatment.name} est ajouté aux traitements.`);
    status.current?.focus({ preventScroll: true });
    await load();
  }

  if (!data) {
    return loadFailed ? (
      <div role="alert" className="mt-8">
        <p>Vos traitements ne s’affichent pas. Réessayez dans un instant.</p>
        <button onClick={load} className={`${secondaryButton} mt-4`}>
          Réessayer
        </button>
      </div>
    ) : (
      <p role="status" className="mt-8">
        Chargement de vos traitements…
      </p>
    );
  }

  const doses = data.current
    .flatMap((treatment) =>
      treatment.doses.map((dose) => ({ treatment, dose })),
    )
    .sort((a, b) => a.dose.scheduledAt.localeCompare(b.dose.scheduledAt));

  return (
    <>
      {loadFailed && (
        <div role="alert" className={`mt-6 ${waitNotice}`}>
          <p>La page n’est plus à jour : le service ne répond pas.</p>
          <button onClick={load} className={`${secondaryButton} mt-3`}>
            Réessayer
          </button>
        </div>
      )}
      {error && (
        <p role="alert" className={`mt-6 ${badNotice}`}>
          {error}
        </p>
      )}
      {/* Always on the page: screen readers only announce changes inside it. */}
      <p
        role="status"
        ref={status}
        tabIndex={-1}
        className={done && `mt-6 ${goodNotice}`}
      >
        {done}
      </p>

      <section aria-labelledby="today-title" className={`mt-6 ${card}`}>
        <h2 id="today-title" className={cardTitle}>
          Aujourd’hui
        </h2>
        {doses.length === 0 ? (
          <p className={`mt-3 ${muted}`}>Aucune prise prévue aujourd’hui.</p>
        ) : (
          <ul className="mt-4 divide-y divide-[#DCEBE8]">
            {doses.map(({ treatment, dose }) => (
              <DoseRow
                key={`${treatment.id}-${dose.scheduledAt}`}
                treatment={treatment}
                dose={dose}
                busy={busy === `${treatment.id}-${dose.scheduledAt}`}
                onMark={mark}
              />
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="list-title" className={`mt-6 ${card}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2
            id="list-title"
            ref={listTitle}
            tabIndex={-1}
            className={cardTitle}
          >
            Mes médicaments
          </h2>
          {canManage && !adding && (
            <button onClick={() => setAdding(true)} className={secondaryButton}>
              Ajouter un traitement
            </button>
          )}
        </div>
        {adding && (
          <AddTreatment
            today={data.today}
            onAdded={added}
            onCancel={() => setAdding(false)}
          />
        )}
        {data.current.length === 0 ? (
          !adding && (
            <p className={`mt-3 ${muted}`}>
              Aucun traitement en cours.
              {canManage && " Ajoutez celui de votre ordonnance."}
            </p>
          )
        ) : (
          <ul className="mt-4 space-y-4">
            {data.current.map((treatment) => (
              <TreatmentCard
                key={treatment.id}
                treatment={treatment}
                today={data.today}
                busy={busy === treatment.id}
                canManage={canManage}
                onStop={stop}
                onRefill={refill}
              />
            ))}
          </ul>
        )}
      </section>

      {data.finished.length > 0 && (
        <details className={`mt-6 ${card}`}>
          <summary className="cursor-pointer font-semibold">
            Traitements terminés ({data.finished.length})
          </summary>
          <ul className="mt-4 space-y-2">
            {data.finished.map((treatment) => (
              <li key={treatment.id}>
                <span className="font-semibold">{treatment.name}</span>,{" "}
                {treatment.dose}
                <span className={muted}>
                  {" "}
                  — du {formatDate(treatment.startDate)}
                  {treatment.stoppedAt
                    ? ", arrêté"
                    : treatment.endDate &&
                      ` au ${formatDate(treatment.endDate)}`}
                </span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </>
  );
}

function DoseRow({
  treatment,
  dose,
  busy,
  onMark,
}: {
  treatment: Treatment;
  dose: Dose;
  busy: boolean;
  onMark: (treatment: Treatment, dose: Dose, choice: IntakeStatus) => void;
}) {
  const what = `${treatment.name} de ${dose.time}`;
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
      <span className="w-14 font-semibold tabular-nums">{dose.time}</span>
      {/* At least 10rem, so on phones the buttons go to the next line. */}
      <span className="min-w-40 flex-1">
        <span className="font-semibold">{treatment.name}</span>
        <span className={`block ${muted}`}>{treatment.dose}</span>
      </span>
      {dose.due ? (
        <span className="flex gap-2">
          {(["taken", "missed"] as const).map((choice) => (
            <button
              key={choice}
              onClick={() => onMark(treatment, dose, choice)}
              aria-pressed={dose.status === choice}
              aria-disabled={busy}
              aria-label={`${choice === "taken" ? "Pris" : "Oublié"} : ${what}`}
              className={`${secondaryButton} min-h-11 px-4 aria-pressed:border-[#0F766E] aria-pressed:bg-[#0F766E] aria-pressed:text-white`}
            >
              {choice === "taken" ? "Pris" : "Oublié"}
            </button>
          ))}
        </span>
      ) : (
        <span className={muted}>À venir</span>
      )}
    </li>
  );
}

function TreatmentCard({
  treatment,
  today,
  busy,
  canManage,
  onStop,
  onRefill,
}: {
  treatment: Treatment;
  today: string;
  busy: boolean;
  /** Can renew and stop it. */
  canManage: boolean;
  onStop: (treatment: Treatment) => void;
  onRefill: (treatment: Treatment, unitsLeft: number) => void;
}) {
  const [refilling, setRefilling] = useState(false);
  const [units, setUnits] = useState("");
  const { medicine } = treatment;
  const titleId = `treatment-${treatment.id}`;

  return (
    <li
      aria-labelledby={titleId}
      className="rounded-2xl border border-[#DCEBE8] p-4"
    >
      <h3 id={titleId} className="text-lg font-semibold">
        {treatment.name}
      </h3>
      <p>
        {treatment.dose}, à {treatment.times.join(", ")}
      </p>
      <p className={muted}>
        {treatment.startDate > today ? "Commence le" : "Depuis le"}{" "}
        {formatDate(treatment.startDate)}
        {treatment.endDate
          ? `, jusqu’au ${formatDate(treatment.endDate)}`
          : ", sans date de fin"}
      </p>
      {treatment.instructions && (
        <p className="mt-2">« {treatment.instructions} »</p>
      )}
      {treatment.unitsLeft !== null && (
        <p className="mt-2">
          Il reste {treatment.unitsLeft} unité
          {treatment.unitsLeft > 1 ? "s" : ""}
          {treatment.daysLeft !== null &&
            ` (environ ${treatment.daysLeft} jour${treatment.daysLeft > 1 ? "s" : ""})`}
          .
        </p>
      )}
      {treatment.runningOut && (
        <div className={`mt-3 ${waitNotice}`}>
          <p className="font-semibold">
            Bientôt fini : pensez à le renouveler.
          </p>
          {medicine && medicine.stock !== "available" && (
            <p className="mt-1">
              {medicine.name} est{" "}
              {medicine.stock === "low" ? "difficile à trouver" : "en rupture"}{" "}
              en ce moment.
              {medicine.alternativesAvailable > 0 &&
                " La même molécule existe sous une autre marque : demandez à votre pharmacien."}
            </p>
          )}
        </div>
      )}
      {medicine && (
        <p className="mt-3 flex flex-wrap items-center gap-3">
          <StockBadge stock={medicine.stock} />
          <Link href={`/medicines/${medicine.id}`} className={link}>
            Voir {medicine.name} {medicine.dosage}
          </Link>
        </p>
      )}

      {!canManage ? null : refilling ? (
        <form
          className="mt-4 flex flex-wrap items-end gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            onRefill(treatment, Number(units));
            setRefilling(false);
          }}
        >
          <label className="grid gap-1">
            <span className="font-semibold">Unités en réserve</span>
            <input
              type="number"
              inputMode="numeric"
              min={0}
              max={1000}
              required
              autoFocus
              value={units}
              onChange={(event) => setUnits(event.target.value)}
              className="min-h-12 w-32 rounded-[14px] border border-[#6F918B] bg-white px-3 py-2.5 text-base"
            />
          </label>
          <button className={secondaryButton}>Enregistrer</button>
          <button
            type="button"
            onClick={() => setRefilling(false)}
            className={secondaryButton}
          >
            Annuler
          </button>
        </form>
      ) : (
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            onClick={() => {
              setUnits(String(treatment.unitsLeft ?? ""));
              setRefilling(true);
            }}
            aria-disabled={busy}
            aria-label={`J’ai renouvelé ${treatment.name}`}
            className={secondaryButton}
          >
            J’ai renouvelé
          </button>
          <button
            onClick={() => onStop(treatment)}
            aria-disabled={busy}
            aria-label={`Arrêter ${treatment.name}`}
            className={dangerButton}
          >
            Arrêter
          </button>
        </div>
      )}
    </li>
  );
}
