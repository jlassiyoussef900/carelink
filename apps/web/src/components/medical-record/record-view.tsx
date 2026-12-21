"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePatientApi, usePerson } from "@/lib/acting-for";
import {
  badNotice,
  card,
  cardTitle,
  goodNotice,
  muted,
  primaryButton,
  secondaryButton,
  waitNotice,
} from "@/lib/doctor-theme";
import type { EntryBody, EntryKind, MedicalEntry } from "@/lib/types";
import { EntryForm } from "./entry-form";
import { EntryList } from "./entry-list";
import { explain, formatMoment, kindFilters, kindLabel } from "./entry-text";

type RecordData = {
  entries: MedicalEntry[];
  /** Doctor only: completed appointments without a summary. */
  toSummarize?: { id: string; startsAt: string }[];
};

type Mode =
  | { type: "add" }
  | { type: "correct"; entry: MedicalEntry }
  | { type: "summary"; appointment: { id: string; startsAt: string } };

/**
 * A medical record: filters, the timeline, and the forms to add, correct and
 * remove. `path` is the API path of this record.
 */
export function RecordView<T extends RecordData>({
  path,
  viewer,
  header,
}: {
  path: string;
  viewer: "patient" | "doctor";
  /** Shown above the record once it is loaded (the doctor sees who it is). */
  header?: (data: T) => React.ReactNode;
}) {
  const api = usePatientApi();
  // A caregiver only reads.
  const canAdd = usePerson()?.kind !== "caregiver";
  const [kind, setKind] = useState<EntryKind>();
  const [data, setData] = useState<{ kind?: EntryKind; record: T }>();
  const [loadFailed, setLoadFailed] = useState(false);
  const [mode, setMode] = useState<Mode>();
  const [busyId, setBusyId] = useState<string>();
  const [error, setError] = useState<string>();
  const [done, setDone] = useState("");
  const timelineTitle = useRef<HTMLHeadingElement>(null);
  const addButton = useRef<HTMLButtonElement>(null);
  const lastLoad = useRef(0);

  const load = useCallback(async () => {
    // Only the newest answer counts, whichever arrives first.
    const thisLoad = ++lastLoad.current;
    try {
      const record = await api<T>(`${path}${kind ? `?kind=${kind}` : ""}`);
      if (thisLoad !== lastLoad.current) return;
      setData({ kind, record });
      setLoadFailed(false);
    } catch {
      if (thisLoad === lastLoad.current) setLoadFailed(true);
    }
  }, [api, path, kind]);

  useEffect(() => {
    const first = setTimeout(load);
    return () => clearTimeout(first);
  }, [load]);

  function open(next: Mode) {
    setError(undefined);
    setDone("");
    setMode(next);
  }

  function close() {
    setMode(undefined);
    timelineTitle.current?.focus({ preventScroll: true });
  }

  async function save(body: EntryBody) {
    if (!mode) return;
    // Errors go back to the form, which shows them.
    await api(
      mode.type === "correct" ? `${path}/${mode.entry.id}/correction` : path,
      { method: "POST", body },
    );
    setMode(undefined);
    setDone(
      mode.type === "correct"
        ? "Correction enregistrée. L’ancienne version est conservée."
        : mode.type === "summary"
          ? "Compte rendu enregistré. Le patient peut le lire."
          : `${kindLabel[body.kind]} ajouté${body.kind === "condition" || body.kind === "allergy" ? "e" : ""} au dossier.`,
    );
    timelineTitle.current?.focus({ preventScroll: true });
    await load();
  }

  async function remove(entry: MedicalEntry) {
    if (busyId) return;
    if (
      !window.confirm(
        `Supprimer « ${entry.title} » du dossier ? Elle n’apparaîtra plus, mais reste dans l’historique.`,
      )
    ) {
      return;
    }
    setBusyId(entry.id);
    setError(undefined);
    setDone("");
    try {
      await api(`${path}/${entry.id}`, { method: "DELETE" });
      setDone(`« ${entry.title} » supprimé du dossier.`);
      timelineTitle.current?.focus({ preventScroll: true });
    } catch (caught) {
      setError(explain(caught));
    }
    await load();
    setBusyId(undefined);
  }

  if (!data) {
    return loadFailed ? (
      <div role="alert" className="mt-8">
        <p>Le dossier ne s’affiche pas. Réessayez dans un instant.</p>
        <button onClick={load} className={`${secondaryButton} mt-4`}>
          Réessayer
        </button>
      </div>
    ) : (
      <p role="status" className="mt-8">
        Chargement du dossier…
      </p>
    );
  }

  const { record } = data;
  const changingFilter = data.kind !== kind;
  const filterLabel = kindFilters.find((f) => f.kind === kind)?.label;

  return (
    <>
      {header?.(record)}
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
      <p role="status" className={done && `mt-6 ${goodNotice}`}>
        {done}
      </p>

      {record.toSummarize && record.toSummarize.length > 0 && (
        <section aria-labelledby="summaries-title" className={`mt-6 ${card}`}>
          <h2 id="summaries-title" className={cardTitle}>
            Comptes rendus à rédiger
          </h2>
          <ul className="mt-3 divide-y divide-[#E3E1D9]">
            {record.toSummarize.map((appointment) => (
              <li
                key={appointment.id}
                className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3"
              >
                <span className="flex-1 first-letter:uppercase">
                  Consultation du {formatMoment(appointment.startsAt)}
                </span>
                <button
                  onClick={() => open({ type: "summary", appointment })}
                  aria-label={`Rédiger le compte rendu de la consultation du ${formatMoment(appointment.startsAt)}`}
                  className={primaryButton}
                >
                  Rédiger le compte rendu
                </button>
              </li>
            ))}
          </ul>
          {mode?.type === "summary" && (
            <EntryForm
              key={mode.appointment.id}
              heading="Compte rendu de consultation"
              appointment={mode.appointment}
              onSubmit={save}
              onCancel={close}
            />
          )}
        </section>
      )}

      <section aria-labelledby="timeline-title" className={`mt-6 ${card}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2
            id="timeline-title"
            ref={timelineTitle}
            tabIndex={-1}
            className={cardTitle}
          >
            Historique de santé
          </h2>
          {canAdd && mode?.type !== "add" && (
            <button
              ref={addButton}
              onClick={() => open({ type: "add" })}
              className={primaryButton}
            >
              Ajouter une information
            </button>
          )}
        </div>

        {!canAdd && (
          <p className={`mt-3 ${muted}`}>
            Vous pouvez lire ce dossier, pas le modifier.
          </p>
        )}
        {mode?.type === "add" && (
          <EntryForm
            heading="Nouvelle information"
            onSubmit={save}
            onCancel={close}
          />
        )}
        {mode?.type === "correct" && (
          <EntryForm
            key={mode.entry.id}
            heading={`Corriger : ${mode.entry.title}`}
            initial={mode.entry}
            onSubmit={save}
            onCancel={close}
          />
        )}

        <div
          role="group"
          aria-label="Afficher"
          className="mt-5 flex flex-wrap gap-2"
        >
          {kindFilters.map((filter) => (
            <button
              key={filter.label}
              onClick={() => setKind(filter.kind)}
              aria-pressed={kind === filter.kind}
              className={`${secondaryButton} aria-pressed:border-[#0B6E4F] aria-pressed:bg-[#D9EBDF] aria-pressed:text-[#08513A]`}
            >
              {filter.label}
            </button>
          ))}
        </div>

        <div className={changingFilter ? "opacity-50" : ""}>
          {record.entries.length === 0 ? (
            <p className={`mt-5 ${muted}`}>
              {kind
                ? `Rien dans « ${filterLabel} » pour le moment.`
                : "Le dossier est vide pour le moment."}
            </p>
          ) : (
            <EntryList
              entries={record.entries}
              viewer={viewer}
              busyId={busyId}
              onCorrect={(entry) => open({ type: "correct", entry })}
              onRemove={remove}
            />
          )}
        </div>
      </section>
    </>
  );
}
