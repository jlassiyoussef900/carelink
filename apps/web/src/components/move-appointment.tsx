"use client";

import { useEffect, useRef, useState } from "react";
import { usePatientApi } from "@/lib/acting-for";
import { api, ApiError } from "@/lib/api";
import {
  badNotice,
  muted,
  primaryButton,
  secondaryButton,
} from "@/lib/doctor-theme";
import type { Appointment, Slot } from "@/lib/types";

const timeZone = "Africa/Tunis";
const DAY_MS = 24 * 60 * 60 * 1000;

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
const numericDate = new Intl.DateTimeFormat("en-GB", {
  timeZone,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** YYYY-MM-DD in Tunis, for the API. */
function tunisDate(date: Date): string {
  const parts = numericDate.formatToParts(date);
  const get = (type: string) => parts.find((part) => part.type === type)?.value;
  return `${get("year")}-${get("month")}-${get("day")}`;
}

export const when = (startsAt: string) => {
  const start = new Date(startsAt);
  return `${dayFormat.format(start)} à ${timeFormat.format(start)}`;
};

function groupByDay(slots: Slot[]): [string, Slot[]][] {
  const days = new Map<string, Slot[]>();
  for (const slot of slots) {
    const day = dayFormat.format(new Date(slot.startsAt));
    days.set(day, [...(days.get(day) ?? []), slot]);
  }
  return [...days];
}

function explain(error: unknown): string {
  if (error instanceof ApiError && error.status === 409) {
    // Two of these messages come from the shared helper, in English.
    if (/créneau|Another appointment/.test(error.message)) {
      return "Cette heure vient d’être prise. Choisissez-en une autre.";
    }
    if (error.message.includes("just changed")) {
      return "Ce rendez-vous vient de changer.";
    }
    return `Impossible de déplacer ce rendez-vous : ${error.message}.`;
  }
  if (error instanceof ApiError && error.status === 401) {
    return "Votre session a expiré. Reconnectez-vous.";
  }
  return "Le service ne répond pas. Réessayez dans un instant.";
}

/**
 * Picks a new time among the doctor's free slots, then moves the appointment.
 * `byClinic`: the doctor or their secretary, whose move is done at once.
 */
export function MoveAppointment({
  appointment,
  byClinic,
  onMoved,
  onClose,
}: {
  appointment: Appointment;
  byClinic: boolean;
  /** Called with the sentence to show once the move is saved. */
  onMoved: (message: string) => void;
  onClose: () => void;
}) {
  const patientApi = usePatientApi();
  const [week, setWeek] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ week: number; slots?: Slot[] }>();
  const [selected, setSelected] = useState<Slot>();
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string>();
  const heading = useRef<HTMLHeadingElement>(null);
  const confirmTitle = useRef<HTMLParagraphElement>(null);
  const doctorId = appointment.doctor.id;
  const headingId = `move-title-${appointment.id}`;

  useEffect(() => heading.current?.focus(), []);
  useEffect(() => {
    if (selected) confirmTitle.current?.focus();
  }, [selected]);

  useEffect(() => {
    let ignore = false;
    const from = tunisDate(new Date(Date.now() + week * 7 * DAY_MS));
    api<Slot[]>(`/doctors/${doctorId}/slots?from=${from}&days=7`).then(
      (slots) => !ignore && setResult({ week, slots }),
      () => !ignore && setResult({ week }),
    );
    return () => {
      ignore = true;
    };
  }, [doctorId, week, attempt]);

  function reload() {
    setResult(undefined);
    setAttempt((n) => n + 1);
  }

  async function move() {
    if (!selected || sending) return;
    setSending(true);
    setError(undefined);
    try {
      await patientApi(`/appointments/${appointment.id}/reschedule`, {
        method: "POST",
        body: { startsAt: selected.startsAt },
      });
      const to = when(selected.startsAt);
      onMoved(
        byClinic
          ? `Rendez-vous déplacé au ${to}. Le patient est prévenu.`
          : appointment.status === "confirmed"
            ? `Demande de déplacement au ${to} envoyée. Le rendez-vous du ${when(appointment.startsAt)} reste prévu jusqu’à la réponse.`
            : `Demande déplacée au ${to}. Le médecin doit la confirmer.`,
      );
    } catch (caught) {
      setError(explain(caught));
      setSelected(undefined);
      heading.current?.focus();
      reload();
    }
    setSending(false);
  }

  const current = result?.week === week ? result : undefined;
  // Its own time is never a choice.
  const slots = current?.slots?.filter(
    (slot) =>
      new Date(slot.startsAt).getTime() !==
      new Date(appointment.startsAt).getTime(),
  );

  return (
    <section
      aria-labelledby={headingId}
      className="mt-4 w-full rounded-2xl border border-[#6F918B] bg-[#F4FAF8] p-4"
    >
      <h3
        id={headingId}
        ref={heading}
        tabIndex={-1}
        className="text-lg font-bold"
      >
        Déplacer le rendez-vous du {when(appointment.startsAt)}
      </h3>
      {!byClinic && appointment.status === "confirmed" && (
        <p className={`mt-1 ${muted}`}>
          Votre rendez-vous reste prévu tant que le cabinet n’a pas accepté la
          nouvelle heure.
        </p>
      )}
      {error && (
        <p role="alert" className={`mt-3 ${badNotice}`}>
          {error}
        </p>
      )}

      {selected ? (
        <div className="mt-4">
          <p ref={confirmTitle} tabIndex={-1} className="font-semibold">
            Nouvelle heure : {when(selected.startsAt)}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              onClick={move}
              aria-disabled={sending}
              className={primaryButton}
            >
              {sending
                ? "Envoi…"
                : byClinic
                  ? "Déplacer le rendez-vous"
                  : "Demander ce déplacement"}
            </button>
            <button
              onClick={() => {
                setSelected(undefined);
                heading.current?.focus();
              }}
              className={secondaryButton}
            >
              Choisir une autre heure
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              onClick={() => setWeek(Math.max(0, week - 1))}
              aria-disabled={week === 0}
              className={secondaryButton}
            >
              7 jours précédents
            </button>
            <button
              onClick={() => setWeek(week + 1)}
              className={secondaryButton}
            >
              7 jours suivants
            </button>
          </div>
          {!current && (
            <p role="status" className="mt-3">
              Chargement des créneaux…
            </p>
          )}
          {current && !slots && (
            <div role="alert" className="mt-3">
              <p>Les créneaux ne s’affichent pas.</p>
              <button onClick={reload} className={`${secondaryButton} mt-2`}>
                Réessayer
              </button>
            </div>
          )}
          {slots?.length === 0 && (
            <p role="status" className={`mt-3 ${muted}`}>
              Aucun créneau libre sur ces 7 jours.
            </p>
          )}
          {groupByDay(slots ?? []).map(([day, daySlots]) => (
            <div key={day} className="mt-4">
              <h4 className="font-semibold first-letter:uppercase">{day}</h4>
              <ul className="mt-2 flex flex-wrap gap-2">
                {daySlots.map((slot) => (
                  <li key={slot.startsAt}>
                    <button
                      type="button"
                      onClick={() => setSelected(slot)}
                      aria-label={`Choisir ${when(slot.startsAt)}`}
                      className="min-h-11 rounded-xl border border-[#0F766E] bg-[#E6F5F1] px-4 py-2 font-semibold tabular-nums text-[#0B5750] hover:bg-[#D8EFEA]"
                    >
                      {timeFormat.format(new Date(slot.startsAt))}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </>
      )}

      <button onClick={onClose} className={`${secondaryButton} mt-4`}>
        Fermer
      </button>
    </section>
  );
}
