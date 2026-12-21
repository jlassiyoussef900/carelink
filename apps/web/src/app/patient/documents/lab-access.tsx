"use client";

import { useState } from "react";
import { LoadProblem } from "@/components/load-problem";
import { api, ApiError } from "@/lib/api";
import {
  badNotice,
  card,
  cardTitle,
  field,
  muted,
  primaryButton,
  secondaryButton,
} from "@/lib/doctor-theme";
import type { AllowedLab, LabSearchResult } from "@/lib/types";
import { useApi } from "@/lib/use-api";

const failed = (caught: unknown, what: string) =>
  caught instanceof ApiError && caught.status === 401
    ? "Votre session a expiré. Reconnectez-vous."
    : `${what} : le service ne répond pas. Réessayez.`;

/**
 * The labs the patient allows to put results in their documents. A lab sees
 * only the name and birth date of a patient who allows it, never their files.
 */
export function LabAccess() {
  const allowed = useApi<{ labs: AllowedLab[] }>("/labs/allowed");
  const [q, setQ] = useState("");
  // One page of 20: past that, the patient narrows it by name.
  const all = useApi<LabSearchResult>(`/labs?${new URLSearchParams({ q })}`);
  const [chosen, setChosen] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function act(work: () => Promise<void>, what: string) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await work();
    } catch (caught) {
      setError(failed(caught, what));
    } finally {
      setBusy(false);
    }
  }

  const list = allowed.data?.labs ?? [];
  const others = (all.data?.items ?? []).filter(
    (lab) => !list.some((a) => a.id === lab.id),
  );

  return (
    <section aria-labelledby="labs-title" className={`${card} mt-8`}>
      <h2 id="labs-title" tabIndex={-1} className={cardTitle}>
        Laboratoires autorisés
      </h2>
      <p className={`mt-1 ${muted}`}>
        Un laboratoire autorisé peut déposer vos résultats ici. Il voit
        seulement votre nom et votre date de naissance, jamais vos documents.
        Vous pouvez retirer l’accord à tout moment.
      </p>
      <p role="status" className="sr-only">
        {notice}
      </p>
      {error && (
        <p role="alert" className={`mt-3 ${badNotice}`}>
          {error}
        </p>
      )}
      {allowed.failed ? (
        <LoadProblem onRetry={allowed.reload} />
      ) : !allowed.data ? (
        <p role="status" className="mt-3">
          Chargement…
        </p>
      ) : list.length === 0 ? (
        <p className={`mt-3 ${muted}`}>Aucun laboratoire pour l’instant.</p>
      ) : (
        <ul className="mt-3 divide-y divide-[#DCEBE8]">
          {list.map((lab) => (
            <li
              key={lab.id}
              className="flex flex-wrap items-center justify-between gap-2 py-2"
            >
              <span>
                {lab.name}, {lab.city.name}
              </span>
              <button
                type="button"
                aria-disabled={busy}
                onClick={() => {
                  if (
                    !window.confirm(
                      `Retirer l’accord à ${lab.name} ? Il ne pourra plus vous envoyer de résultats.`,
                    )
                  )
                    return;
                  void act(async () => {
                    await api(`/labs/${lab.id}/allow`, { method: "DELETE" });
                    allowed.setData({
                      labs: list.filter((l) => l.id !== lab.id),
                    });
                    setNotice(
                      `${lab.name} ne peut plus vous envoyer de résultats.`,
                    );
                    window.document.getElementById("labs-title")?.focus();
                  }, "L’accord n’a pas été retiré");
                }}
                className="min-h-11 rounded-xl px-3 font-semibold text-red-800 underline underline-offset-4 hover:bg-red-50 aria-disabled:opacity-60"
              >
                Retirer<span className="sr-only"> l’accord à {lab.name}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <form
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          const typed = new FormData(event.currentTarget).get("lab-name");
          setQ(String(typed ?? "").trim());
          setChosen("");
        }}
        className="mt-4 flex flex-wrap items-end gap-3"
      >
        <label className="grid min-w-0 flex-1 basis-60 gap-1 font-semibold">
          Chercher un laboratoire par son nom
          <input
            name="lab-name"
            maxLength={100}
            className={`${field} w-full min-w-0 font-normal`}
          />
        </label>
        <button type="submit" className={secondaryButton}>
          Chercher
        </button>
      </form>
      {all.data && others.length === 0 && q && (
        <p role="status" className={`mt-3 ${muted}`}>
          Aucun autre laboratoire ne correspond à « {q} ».
        </p>
      )}
      {all.data && others.length > 0 && (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            const lab = others.find((l) => l.id === chosen);
            if (!lab) return setError("Choisissez un laboratoire.");
            void act(async () => {
              await api(`/labs/${lab.id}/allow`, { method: "PUT" });
              allowed.setData({
                labs: [
                  {
                    id: lab.id,
                    name: lab.name,
                    city: lab.city,
                    allowedAt: new Date().toISOString(),
                  },
                  ...list,
                ],
              });
              setChosen("");
              setNotice(
                `${lab.name} peut maintenant vous envoyer vos résultats.`,
              );
            }, "Le laboratoire n’a pas été autorisé");
          }}
          className="mt-4 flex flex-wrap items-end gap-3"
        >
          <label className="grid min-w-0 flex-1 basis-60 gap-1 font-semibold">
            Autoriser un laboratoire
            <select
              value={chosen}
              onChange={(event) => setChosen(event.target.value)}
              className={`${field} w-full min-w-0 font-normal`}
            >
              <option value="">Choisissez un laboratoire</option>
              {others.map((lab) => (
                <option key={lab.id} value={lab.id}>
                  {lab.name}, {lab.city.name}
                </option>
              ))}
            </select>
          </label>
          <button type="submit" aria-disabled={busy} className={primaryButton}>
            Autoriser
          </button>
        </form>
      )}
    </section>
  );
}
