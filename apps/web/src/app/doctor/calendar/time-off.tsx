"use client";

import { useRef, useState } from "react";
import { LoadProblem } from "@/components/load-problem";
import { ApiError, api } from "@/lib/api";
import {
  badNotice,
  card,
  field,
  goodNotice,
  muted,
  primaryButton,
  secondaryButton,
} from "@/lib/doctor-theme";
import type { TimeOff } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { dayText, today } from "./dates";

function periodText(period: TimeOff) {
  const first = dayText(period.startsOn, true);
  return period.startsOn === period.endsOn
    ? first
    : `du ${first} au ${dayText(period.endsOn, true)}`;
}

export function TimeOffManager() {
  const list = useApi<TimeOff[]>("/doctors/me/time-off");
  const [startsOn, setStartsOn] = useState("");
  const [endsOn, setEndsOn] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ good: boolean; text: string }>();
  const firstField = useRef<HTMLInputElement>(null);

  async function add(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage(undefined);
    try {
      const created = await api<TimeOff & { appointmentsDuring: number }>(
        "/doctors/me/time-off",
        {
          method: "POST",
          body: { startsOn, endsOn: endsOn || startsOn, reason },
        },
      );
      const { appointmentsDuring, ...period } = created;
      list.setData(
        [...(list.data ?? []), period].sort((a, b) =>
          a.startsOn.localeCompare(b.startsOn),
        ),
      );
      setStartsOn("");
      setEndsOn("");
      setReason("");
      setMessage({
        good: true,
        text:
          appointmentsDuring === 0
            ? "Congé ajouté."
            : `Congé ajouté. ${appointmentsDuring} rendez-vous restent prévus pendant ce congé : pensez à les déplacer ou à les annuler.`,
      });
    } catch (caught) {
      setMessage({
        good: false,
        text:
          caught instanceof ApiError
            ? caught.message
            : "Le congé n’a pas pu être ajouté. Réessayez.",
      });
      firstField.current?.focus();
    } finally {
      setBusy(false);
    }
  }

  async function remove(period: TimeOff) {
    if (!window.confirm(`Supprimer le congé ${periodText(period)} ?`)) return;
    try {
      await api(`/doctors/me/time-off/${period.id}`, { method: "DELETE" });
      list.setData(list.data?.filter((p) => p.id !== period.id));
      setMessage({ good: true, text: "Congé supprimé." });
    } catch {
      setMessage({ good: false, text: "Le congé n’a pas pu être supprimé." });
    }
  }

  return (
    <section aria-labelledby="time-off-title" className={`mt-10 ${card}`}>
      <h2 id="time-off-title" className="text-2xl font-semibold">
        Congés
      </h2>
      <form onSubmit={add} className="mt-4 grid gap-4 sm:grid-cols-3">
        <label className="grid min-w-0 gap-1 font-semibold">
          Premier jour
          <input
            ref={firstField}
            type="date"
            required
            min={today()}
            value={startsOn}
            onChange={(e) => setStartsOn(e.target.value)}
            className={`${field} w-full min-w-0`}
          />
        </label>
        <label className="grid min-w-0 gap-1 font-semibold">
          Dernier jour{" "}
          <span className={`text-sm font-normal ${muted}`}>
            (si plusieurs jours)
          </span>
          <input
            type="date"
            min={startsOn || today()}
            value={endsOn}
            onChange={(e) => setEndsOn(e.target.value)}
            className={`${field} w-full min-w-0`}
          />
        </label>
        <label className="grid min-w-0 gap-1 font-semibold">
          Motif{" "}
          <span className={`text-sm font-normal ${muted}`}>(facultatif)</span>
          <input
            type="text"
            maxLength={120}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className={`${field} w-full min-w-0`}
          />
        </label>
        <div className="sm:col-span-3">
          <button type="submit" className={primaryButton} disabled={busy}>
            {busy ? "Ajout…" : "Ajouter le congé"}
          </button>
        </div>
      </form>
      <div role="status" aria-live="polite">
        {message && (
          <p className={`mt-4 ${message.good ? goodNotice : badNotice}`}>
            {message.text}
          </p>
        )}
      </div>

      <h3 className="mt-6 text-lg font-semibold">Congés à venir</h3>
      {list.failed ? (
        <LoadProblem onRetry={list.reload} />
      ) : !list.data ? (
        <p className="mt-2">Chargement…</p>
      ) : list.data.length === 0 ? (
        <p className={`mt-2 ${muted}`}>Aucun congé prévu.</p>
      ) : (
        <ul className="mt-2 grid gap-2">
          {list.data.map((period) => (
            <li
              key={period.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#F6F5F1] p-3"
            >
              <span className="min-w-0">
                <span className="font-semibold first-letter:uppercase">
                  {periodText(period)}
                </span>
                {period.reason && (
                  <span className={muted}> · {period.reason}</span>
                )}
              </span>
              <button
                type="button"
                className={secondaryButton}
                onClick={() => remove(period)}
              >
                Supprimer
                <span className="sr-only"> le congé {periodText(period)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
