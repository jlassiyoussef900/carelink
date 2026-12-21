"use client";

import { useEffect, useRef, useState } from "react";
import { ApiError, api } from "@/lib/api";
import { muted, primaryButton, secondaryButton } from "@/lib/doctor-theme";
import type { Family, FamilyLink, Slot } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { PersonSelect } from "@/components/person-select";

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
    if (problem.status === 401) {
      return "Votre session a expiré. Reconnectez-vous.";
    }
    // The API says why in French, for example that the time was taken. Status 0
    // is the service that can't be reached. Only a 500 has nothing to show.
    if (problem.status < 500) return problem.message;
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
  /** With the family member it is for, if it isn't the user. */
  onBooked: (person?: FamilyLink) => void;
  /** The slot or the patient's time was taken meanwhile: reload the list. */
  onTaken: () => void;
}) {
  const family = useApi<Family>("/family");
  const people = family.data?.people.filter(({ can }) => can.appointments) ?? [];
  const [patientId, setPatientId] = useState("");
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
    if (sending) return;
    setSending(true);
    setError(undefined);
    try {
      await api("/appointments", {
        method: "POST",
        body: { doctorId, startsAt: slot.startsAt },
        patientId: patientId || undefined,
      });
      onBooked(people.find((person) => person.patientId === patientId));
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
      className="mt-6 rounded-2xl border border-[#DCEBE8] bg-[#F4FAF8] p-4 sm:p-5"
    >
      <p id="book-slot-question">
        Demander un rendez-vous avec <strong>Dr {doctorName}</strong>,{" "}
        {dayFormat.format(start)} à {timeFormat.format(start)} ({minutes} min) ?
      </p>
      <p className={`mt-1 ${muted}`}>
        Le médecin doit confirmer votre demande.
      </p>
      {people.length > 0 && (
        <div className="mt-4">
          <PersonSelect
            people={people}
            value={patientId}
            onChange={setPatientId}
          />
        </div>
      )}
      {error && (
        <p role="alert" className="mt-3 text-red-800">
          {error}
        </p>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onCancel}
          className={secondaryButton}
        >
          Annuler
        </button>
        <button
          type="button"
          onClick={confirm}
          // Not `disabled`, which would make the keyboard lose its place.
          aria-disabled={sending}
          className={primaryButton}
        >
          {sending ? "Envoi…" : "Confirmer"}
        </button>
      </div>
    </div>
  );
}
