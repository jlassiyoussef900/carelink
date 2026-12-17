"use client";

import { useEffect, useRef, useState } from "react";
import { ApiError, api } from "@/lib/api";
import type { Slot } from "@/lib/types";

const timeZone = "Africa/Tunis";
const dayFormat = new Intl.DateTimeFormat("fr-FR", {
  timeZone,
  weekday: "long",
  day: "numeric",
  month: "long",
});
const timeFormat = new Intl.DateTimeFormat("fr-FR", {
  timeZone,
  hour: "2-digit",
  minute: "2-digit",
});

function explain(problem: unknown): string {
  if (problem instanceof ApiError) {
    // 409: the time was taken meanwhile; 403: for example the doctor's own page.
    if (problem.status === 409 || problem.status === 403)
      return problem.message;
    if (problem.status === 401) {
      return "Votre session a expiré. Reconnectez-vous.";
    }
  }
  return "La demande n’a pas pu être envoyée. Réessayez.";
}

/** Asks the patient to confirm, then sends the request. */
export function BookSlot({
  doctorId,
  doctorName,
  slot,
  onCancel,
  onBooked,
  onTaken,
}: {
  doctorId: string;
  doctorName: string;
  slot: Slot;
  onCancel: () => void;
  onBooked: () => void;
  /** The slot or the patient's time was taken meanwhile: reload the list. */
  onTaken: () => void;
}) {
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string>();
  const box = useRef<HTMLDivElement>(null);
  const start = new Date(slot.startsAt);
  const minutes = (Date.parse(slot.endsAt) - start.getTime()) / 60_000;

  // The box is below the list, which can be long: bring it into view. The
  // parent gives each slot its own key, so this runs again for a new time.
  useEffect(() => {
    box.current?.focus();
  }, []);

  async function confirm() {
    setSending(true);
    setError(undefined);
    try {
      await api("/appointments", {
        method: "POST",
        body: { doctorId, startsAt: slot.startsAt },
      });
      onBooked();
    } catch (problem) {
      setError(explain(problem));
      if (problem instanceof ApiError && problem.status === 409) onTaken();
    } finally {
      setSending(false);
    }
  }

  return (
    <div
      ref={box}
      tabIndex={-1}
      aria-labelledby="book-slot-question"
      role="group"
      className="mt-6 rounded-xl border border-teal-200 bg-teal-50/50 p-4 focus:outline-none focus:ring-2 focus:ring-teal-700"
    >
      <p id="book-slot-question">
        Demander un rendez-vous avec <strong>Dr {doctorName}</strong>,{" "}
        {dayFormat.format(start)} à {timeFormat.format(start)} ({minutes} min) ?
      </p>
      <p className="mt-1 text-sm text-slate-700">
        Le médecin doit confirmer votre demande.
      </p>
      {error && (
        <p role="alert" className="mt-3 text-red-700">
          {error}
        </p>
      )}
      <div className="mt-4 flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium hover:bg-slate-50"
        >
          Annuler
        </button>
        <button
          type="button"
          onClick={confirm}
          disabled={sending}
          className="rounded-lg bg-teal-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-60"
        >
          {sending ? "Envoi…" : "Confirmer"}
        </button>
      </div>
    </div>
  );
}
