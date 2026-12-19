"use client";

import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { usePatientApi } from "@/lib/acting-for";
import { api, ApiError } from "@/lib/api";
import {
  badNotice,
  field,
  muted,
  primaryButton,
  secondaryButton,
} from "@/lib/doctor-theme";
import type { Medicine, MedicineSearchResult, Treatment } from "@/lib/types";

const MAX_TIMES = 6;
const label = "grid gap-1";
const labelText = "font-semibold";

/** The form to copy a treatment from a prescription. */
export function AddTreatment({
  today,
  onAdded,
  onCancel,
}: {
  today: string;
  onAdded: (treatment: Treatment) => void;
  onCancel: () => void;
}) {
  const patientApi = usePatientApi();
  const [name, setName] = useState("");
  const [medicine, setMedicine] = useState<Medicine>();
  const [matches, setMatches] = useState<Medicine[]>([]);
  const [dose, setDose] = useState("");
  const [times, setTimes] = useState(["08:00"]);
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState("");
  const [unitsLeft, setUnitsLeft] = useState("");
  const [unitsPerDose, setUnitsPerDose] = useState("1");
  const [instructions, setInstructions] = useState("");
  const [error, setError] = useState<string>();
  const [sending, setSending] = useState(false);
  const errorBox = useRef<HTMLParagraphElement>(null);
  const nameField = useRef<HTMLInputElement>(null);
  /** The time field to focus once the list of times has changed. */
  const [focusTime, setFocusTime] = useState<number>();

  useEffect(() => {
    nameField.current?.focus();
  }, []);

  useEffect(() => {
    if (focusTime === undefined) return;
    document.getElementById(`time-${focusTime}`)?.focus();
    const done = setTimeout(() => setFocusTime(undefined));
    return () => clearTimeout(done);
  }, [focusTime, times]);

  // Suggests medicines from CareLink's list while the name is typed.
  useEffect(() => {
    const q = name.trim();
    if (medicine || q.length < 2) {
      const clear = setTimeout(() => setMatches([]));
      return () => clearTimeout(clear);
    }
    let ignore = false;
    const wait = setTimeout(() => {
      api<MedicineSearchResult>(`/medicines?q=${encodeURIComponent(q)}`).then(
        (result) => !ignore && setMatches(result.items.slice(0, 5)),
        () => !ignore && setMatches([]),
      );
    }, 300);
    return () => {
      ignore = true;
      clearTimeout(wait);
    };
  }, [name, medicine]);

  function choose(chosen: Medicine) {
    setMedicine(chosen);
    setName(`${chosen.name} ${chosen.dosage}`);
    setMatches([]);
  }

  function unlink() {
    setMedicine(undefined);
    nameField.current?.focus();
  }

  function setTime(index: number, value: string) {
    setTimes(times.map((time, i) => (i === index ? value : time)));
  }

  function removeTime(index: number) {
    setTimes(times.filter((_, i) => i !== index));
    // The removed field had the focus: go to the one before.
    setFocusTime(Math.max(0, index - 1));
  }

  function addTime() {
    setTimes([...times, ""]);
    setFocusTime(times.length);
  }

  function showError(message: string) {
    flushSync(() => setError(message));
    errorBox.current?.focus();
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (sending) return;
    const problem =
      new Set(times).size !== times.length
        ? "Chaque heure ne peut être choisie qu’une fois."
        : endDate && endDate < startDate
          ? "La date de fin est avant la date de début."
          : undefined;
    if (problem) return showError(problem);
    setSending(true);
    setError(undefined);
    try {
      const treatment = await patientApi<Treatment>("/treatments", {
        method: "POST",
        body: {
          medicineId: medicine?.id,
          name: name.trim(),
          dose: dose.trim(),
          times,
          startDate,
          endDate: endDate || undefined,
          instructions: instructions.trim() || undefined,
          unitsLeft: unitsLeft === "" ? undefined : Number(unitsLeft),
          unitsPerDose: Number(unitsPerDose),
        },
      });
      onAdded(treatment);
    } catch (caught) {
      showError(
        caught instanceof ApiError && caught.status === 400
          ? "Vérifiez les champs : une valeur n’est pas acceptée."
          : caught instanceof ApiError && caught.status === 401
            ? "Votre session a expiré. Reconnectez-vous."
            : "Le traitement n’a pas été ajouté : le service ne répond pas.",
      );
    }
    setSending(false);
  }

  return (
    <form
      onSubmit={submit}
      aria-labelledby="add-title"
      className="mt-4 grid gap-4 rounded-2xl border border-[#DCEBE8] bg-[#F4FAF8] p-4 sm:p-5"
    >
      <h3 id="add-title" className="text-lg font-semibold">
        Ajouter un traitement
      </h3>
      {error && (
        <p ref={errorBox} tabIndex={-1} role="alert" className={badNotice}>
          {error}
        </p>
      )}

      <div className={label}>
        <label htmlFor="treatment-name" className={labelText}>
          Médicament
        </label>
        <input
          id="treatment-name"
          ref={nameField}
          required
          maxLength={120}
          autoComplete="off"
          readOnly={!!medicine}
          aria-describedby="treatment-name-help"
          value={name}
          onChange={(event) => setName(event.target.value)}
          className={`${field} read-only:bg-[#E6F5F1]`}
        />
        <span id="treatment-name-help" className={`text-sm ${muted}`}>
          {medicine
            ? "Lié à la liste CareLink : son stock s’affiche."
            : "Tel qu’il est écrit sur l’ordonnance."}
        </span>
        {medicine && (
          <button
            type="button"
            onClick={unlink}
            className={`${secondaryButton} justify-self-start`}
          >
            Écrire un autre nom
          </button>
        )}
        {matches.length > 0 && (
          <div>
            <p className={`text-sm ${muted}`} id="matches-title">
              Dans la liste CareLink :
            </p>
            <ul aria-labelledby="matches-title" className="mt-1 grid gap-1">
              {matches.map((match) => (
                <li key={match.id}>
                  <button
                    type="button"
                    onClick={() => choose(match)}
                    className="min-h-11 w-full rounded-[14px] border border-[#6F918B] bg-white px-3 py-2 text-left hover:bg-[#E6F5F1]"
                  >
                    <span className="font-semibold">
                      {match.name} {match.dosage}
                    </span>{" "}
                    <span className={muted}>
                      {match.form}, {match.molecule}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <label className={label}>
        <span className={labelText}>Dose à chaque prise</span>
        <input
          required
          maxLength={120}
          placeholder="Par exemple : 1 comprimé"
          value={dose}
          onChange={(event) => setDose(event.target.value)}
          className={field}
        />
      </label>

      <fieldset className="grid gap-2">
        <legend className={labelText}>Heures des prises</legend>
        {times.map((time, index) => (
          <div key={index} className="flex flex-wrap items-center gap-2">
            <input
              id={`time-${index}`}
              type="time"
              required
              aria-label={`Prise ${index + 1}`}
              value={time}
              onChange={(event) => setTime(index, event.target.value)}
              className={field}
            />
            {times.length > 1 && (
              <button
                type="button"
                onClick={() => removeTime(index)}
                aria-label={`Retirer la prise ${index + 1}`}
                className={secondaryButton}
              >
                Retirer
              </button>
            )}
          </div>
        ))}
        {times.length < MAX_TIMES && (
          <button
            type="button"
            onClick={addTime}
            className={`${secondaryButton} justify-self-start`}
          >
            Ajouter une heure
          </button>
        )}
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className={label}>
          <span className={labelText}>Début</span>
          <input
            type="date"
            required
            value={startDate}
            onChange={(event) => setStartDate(event.target.value)}
            className={field}
          />
        </label>
        <label className={label}>
          <span className={labelText}>Fin (si l’ordonnance la donne)</span>
          <input
            type="date"
            min={startDate}
            value={endDate}
            onChange={(event) => setEndDate(event.target.value)}
            className={field}
          />
        </label>
        <label className={label}>
          <span className={labelText}>Unités par prise</span>
          <input
            type="number"
            inputMode="numeric"
            required
            min={1}
            max={20}
            value={unitsPerDose}
            onChange={(event) => setUnitsPerDose(event.target.value)}
            className={field}
          />
        </label>
        <label className={label}>
          <span className={labelText}>Unités en réserve (facultatif)</span>
          <input
            type="number"
            inputMode="numeric"
            min={0}
            max={1000}
            aria-describedby="units-help"
            value={unitsLeft}
            onChange={(event) => setUnitsLeft(event.target.value)}
            className={field}
          />
          <span id="units-help" className={`text-sm ${muted}`}>
            Pour être prévenu quand la boîte est presque finie.
          </span>
        </label>
      </div>

      <label className={label}>
        <span className={labelText}>Instructions du médecin (facultatif)</span>
        <textarea
          rows={2}
          maxLength={500}
          placeholder="Par exemple : pendant le repas"
          value={instructions}
          onChange={(event) => setInstructions(event.target.value)}
          className={field}
        />
      </label>

      <div className="flex flex-wrap gap-2">
        <button aria-disabled={sending} className={primaryButton}>
          {sending ? "Ajout…" : "Ajouter"}
        </button>
        <button type="button" onClick={onCancel} className={secondaryButton}>
          Annuler
        </button>
      </div>
    </form>
  );
}
