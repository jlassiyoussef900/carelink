"use client";

import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { api, ApiError } from "@/lib/api";
import {
  badNotice,
  card,
  cardTitle,
  field,
  muted,
  primaryButton,
} from "@/lib/doctor-theme";
import type { PharmacyDetail } from "@/lib/types";
import { dutyText } from "../pharmacies/opening";

type Duty = PharmacyDetail["duties"][number];

/** Today in Tunis, as YYYY-MM-DD. */
const today = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Tunis" }).format(
    new Date(),
  );

/** The coming duties ("gardes"), added and removed one by one. */
export function DutyPlanner({
  pharmacyId,
  duties,
  onChange,
}: {
  pharmacyId: string;
  duties: Duty[];
  onChange: (duties: Duty[], message: string) => void;
}) {
  const [date, setDate] = useState(today);
  const [from, setFrom] = useState("20:00");
  const [to, setTo] = useState("08:00");
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const errorBox = useRef<HTMLParagraphElement>(null);

  function show(message: string) {
    flushSync(() => setError(message));
    errorBox.current?.focus();
  }

  function showError(caught: unknown, action: string) {
    show(
      caught instanceof ApiError && caught.status === 401
        ? "Votre session a expiré. Reconnectez-vous."
        : caught instanceof ApiError && [400, 409].includes(caught.status)
          ? caught.message
          : `La garde n’a pas été ${action} : le service ne répond pas.`,
    );
  }

  async function add(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    if (!date || !from || !to) {
      return show("Choisissez une date et deux heures.");
    }
    setBusy(true);
    setError(undefined);
    try {
      const duty = await api<Duty>(`/pharmacies/${pharmacyId}/duties`, {
        method: "POST",
        body: { date, from, to },
      });
      onChange(
        [...duties, duty].sort((a, b) => a.startsAt.localeCompare(b.startsAt)),
        `Garde ajoutée : ${dutyText(duty)}.`,
      );
    } catch (caught) {
      showError(caught, "ajoutée");
    } finally {
      setBusy(false);
    }
  }

  async function remove(duty: Duty) {
    if (busy) return;
    setBusy(true);
    setError(undefined);
    try {
      await api(`/pharmacies/${pharmacyId}/duties/${duty.id}`, {
        method: "DELETE",
      });
      onChange(
        duties.filter((other) => other.id !== duty.id),
        `Garde supprimée : ${dutyText(duty)}.`,
      );
      document.getElementById("duty-date")?.focus();
    } catch (caught) {
      showError(caught, "supprimée");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby="duties" className={card}>
      <h2 id="duties" className={cardTitle}>
        Gardes
      </h2>
      <p className={`mt-1 ${muted}`}>
        Pendant une garde, la pharmacie apparaît « De garde » et « Ouverte »,
        même en dehors de ses horaires.
      </p>
      {error && (
        <p
          ref={errorBox}
          tabIndex={-1}
          role="alert"
          className={`mt-4 ${badNotice}`}
        >
          {error}
        </p>
      )}
      {duties.length === 0 ? (
        <p className={`mt-4 ${muted}`}>Aucune garde prévue.</p>
      ) : (
        <ul className="mt-4 divide-y divide-[#E3E1D9]">
          {duties.map((duty) => (
            <li
              key={duty.id}
              className="flex flex-wrap items-center justify-between gap-2 py-2"
            >
              <span>{dutyText(duty)}</span>
              <button
                type="button"
                disabled={busy}
                onClick={() => remove(duty)}
                className="min-h-11 rounded-xl px-3 font-semibold text-red-800 underline underline-offset-4 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Supprimer
                <span className="sr-only"> la garde du {dutyText(duty)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <form
        onSubmit={add}
        noValidate
        className="mt-5 rounded-2xl bg-[#F6F5F1] p-4"
      >
        <h3 className="font-semibold">Ajouter une garde</h3>
        <div className="mt-2 flex flex-wrap items-end gap-3">
          <label className="grid gap-1 text-sm font-semibold">
            Date
            <input
              id="duty-date"
              type="date"
              required
              min={today()}
              value={date}
              onChange={(event) => setDate(event.target.value)}
              className={`${field} font-normal`}
            />
          </label>
          <label className="grid gap-1 text-sm font-semibold">
            De
            <input
              type="time"
              required
              value={from}
              onChange={(event) => setFrom(event.target.value)}
              className={`${field} font-normal`}
            />
          </label>
          <label className="grid gap-1 text-sm font-semibold">
            À
            <input
              type="time"
              required
              value={to}
              aria-describedby="duty-help"
              onChange={(event) => setTo(event.target.value)}
              className={`${field} font-normal`}
            />
          </label>
        </div>
        <p id="duty-help" className={`mt-2 text-sm ${muted}`}>
          Si l’heure de fin est avant l’heure de début, la garde finit le
          lendemain (par exemple 20:00 à 08:00).
        </p>
        <button
          type="submit"
          // Not `disabled`: that would drop the keyboard focus while saving.
          aria-disabled={busy}
          className={`${primaryButton} mt-3`}
        >
          Ajouter la garde
        </button>
      </form>
    </section>
  );
}
