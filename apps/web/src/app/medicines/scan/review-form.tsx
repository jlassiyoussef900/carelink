"use client";

import { useState, type FormEvent, type RefObject } from "react";
import {
  badNotice,
  card,
  cardTitle,
  dangerButton,
  field,
  muted,
  primaryButton,
  secondaryButton,
} from "@/lib/doctor-theme";
import type { ReadMedicine } from "@/lib/types";

export type ReviewedMedicine = { name: string; dosage: string };

type Row = ReadMedicine & { key: number; checked: boolean };

/** The same limit as the API. */
const MAX_MEDICINES = 15;

/** Nothing is looked up before the patient has compared it with the paper. */
export function ReviewForm({
  titleRef,
  photoUrl,
  medicines,
  busy,
  onConfirm,
  onRestart,
}: {
  titleRef: RefObject<HTMLHeadingElement | null>;
  photoUrl: string;
  medicines: ReadMedicine[];
  busy: boolean;
  onConfirm: (medicines: ReviewedMedicine[]) => void;
  onRestart: () => void;
}) {
  const [rows, setRows] = useState<Row[]>(() =>
    medicines.map((medicine, key) => ({ ...medicine, key, checked: false })),
  );
  const [nextKey, setNextKey] = useState(medicines.length);
  const [problem, setProblem] = useState<string>();

  const update = (key: number, change: Partial<Row>) =>
    setRows(rows.map((row) => (row.key === key ? { ...row, ...change } : row)));

  function remove(key: number) {
    setRows(rows.filter((row) => row.key !== key));
    // The button that was pressed is gone.
    titleRef.current?.focus();
  }

  function add() {
    const row = { name: "", dosage: "", certain: true, checked: false };
    setRows([...rows, { ...row, key: nextKey }]);
    setNextKey(nextKey + 1);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const index = rows.findIndex(
      ({ name, dosage, certain, checked }) =>
        !name.trim() || !dosage.trim() || (!certain && !checked),
    );
    const row = rows[index];
    if (row) {
      const [part, what] = !row.name.trim()
        ? ["name", "écrivez le nom"]
        : !row.dosage.trim()
          ? ["dosage", "écrivez le dosage"]
          : ["checked", "vérifiez-le et cochez la case"];
      setProblem(`Médicament ${index + 1} : ${what}.`);
      document.getElementById(`${part}-${row.key}`)?.focus();
      return;
    }
    if (rows.length === 0) {
      setProblem("Ajoutez au moins un médicament.");
      return;
    }
    setProblem(undefined);
    onConfirm(
      rows.map(({ name, dosage }) => ({
        name: name.trim(),
        dosage: dosage.trim(),
      })),
    );
  }

  return (
    <div className="mt-6 grid items-start gap-6 lg:grid-cols-5">
      <figure className={`${card} lg:col-span-2`}>
        {/* A photo that only exists in this browser: nothing to optimise. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={photoUrl}
          alt="L’ordonnance que vous avez prise en photo"
          className="mx-auto max-h-[70vh] rounded-xl"
        />
        <figcaption className={`mt-3 text-center text-sm ${muted}`}>
          Votre photo
        </figcaption>
      </figure>

      <form
        onSubmit={submit}
        noValidate
        aria-labelledby="step-title"
        className={`${card} lg:col-span-3`}
      >
        <h2 id="step-title" ref={titleRef} tabIndex={-1} className={cardTitle}>
          C’est bien ça ?
        </h2>
        <p className={`mt-1 ${muted}`}>
          L’IA peut se tromper. Comparez avec votre ordonnance et corrigez si
          besoin.
        </p>

        {rows.map(({ key, name, dosage, certain, checked }, index) => (
          <fieldset
            key={key}
            className={`mt-5 min-w-0 rounded-2xl border-2 p-4 ${certain ? "border-[#DCEBE8]" : "border-[#C98A00]"}`}
          >
            <legend className="px-2 font-bold">Médicament {index + 1}</legend>
            <div className="flex flex-wrap gap-3">
              <label className="min-w-0 flex-2 basis-44 font-semibold">
                Nom
                <input
                  id={`name-${key}`}
                  value={name}
                  maxLength={100}
                  autoComplete="off"
                  onChange={(event) => update(key, { name: event.target.value })}
                  className={`${field} mt-1.5 block w-full font-normal`}
                />
              </label>
              <label className="min-w-0 flex-1 basis-28 font-semibold">
                Dosage
                <input
                  id={`dosage-${key}`}
                  value={dosage}
                  maxLength={100}
                  autoComplete="off"
                  onChange={(event) =>
                    update(key, { dosage: event.target.value })
                  }
                  className={`${field} mt-1.5 block w-full font-normal`}
                />
              </label>
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              {!certain && (
                <label className="flex min-h-12 flex-1 basis-60 cursor-pointer items-center gap-3 rounded-xl bg-[#FDEDC0] px-3.5 py-2 font-semibold text-[#5C4300]">
                  <input
                    id={`checked-${key}`}
                    type="checkbox"
                    checked={checked}
                    onChange={(event) =>
                      update(key, { checked: event.target.checked })
                    }
                    className="size-5.5 shrink-0 accent-[#0B5750]"
                  />
                  Difficile à lire. Je l’ai vérifié.
                </label>
              )}
              <button
                type="button"
                onClick={() => remove(key)}
                aria-label={`Retirer le médicament ${index + 1}${name && `, ${name}`}`}
                className={dangerButton}
              >
                Retirer
              </button>
            </div>
          </fieldset>
        ))}

        {rows.length < MAX_MEDICINES && (
          <button
            type="button"
            onClick={add}
            className={`${secondaryButton} mt-4`}
          >
            Ajouter un médicament
          </button>
        )}
        {problem && (
          <p role="alert" className={`mt-5 ${badNotice}`}>
            {problem}
          </p>
        )}
        <div className="mt-5 flex flex-wrap gap-2">
          <button aria-disabled={busy} className={`${primaryButton} flex-1`}>
            C’est correct
          </button>
          <button
            type="button"
            onClick={onRestart}
            className={`${secondaryButton} flex-1`}
          >
            Reprendre la photo
          </button>
        </div>
      </form>
    </div>
  );
}
