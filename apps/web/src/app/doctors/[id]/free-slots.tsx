"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { card, cardTitle, muted, secondaryButton } from "@/lib/doctor-theme";
import type { Slot } from "@/lib/types";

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
const hourFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone,
  hour: "2-digit",
  hourCycle: "h23",
});
const numericDate = new Intl.DateTimeFormat("en-GB", {
  timeZone,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** YYYY-MM-DD for the API. Built from parts, as browsers order them differently. */
function tunisDate(date: Date): string {
  const parts = numericDate.formatToParts(date);
  const get = (type: string) => parts.find((part) => part.type === type)?.value;
  return `${get("year")}-${get("month")}-${get("day")}`;
}

function groupByDay(slots: Slot[]): [string, Slot[]][] {
  const days = new Map<string, Slot[]>();
  for (const slot of slots) {
    const day = dayFormat.format(new Date(slot.startsAt));
    days.set(day, [...(days.get(day) ?? []), slot]);
  }
  return [...days];
}

/** The doctor's free slots, one week at a time, starting today. */
export function FreeSlots({ doctorId }: { doctorId: string }) {
  const [week, setWeek] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ week: number; slots?: Slot[] }>();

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

  const current = result?.week === week ? result : undefined;

  return (
    <section aria-labelledby="slots-title" className={`${card} lg:col-span-2`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="slots-title" className={cardTitle}>
          Créneaux libres
        </h2>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setWeek(Math.max(0, week - 1))}
            aria-disabled={week === 0}
            className={secondaryButton}
          >
            7 jours précédents
          </button>
          <button onClick={() => setWeek(week + 1)} className={secondaryButton}>
            7 jours suivants
          </button>
        </div>
      </div>

      {!current && (
        <p role="status" className="mt-4">
          Chargement des créneaux…
        </p>
      )}
      {current && !current.slots && (
        <div role="alert" className="mt-4">
          <p>Les créneaux ne s’affichent pas. Réessayez dans un instant.</p>
          <button
            onClick={() => {
              setResult(undefined);
              setAttempt(attempt + 1);
            }}
            className={`${secondaryButton} mt-3`}
          >
            Réessayer
          </button>
        </div>
      )}
      {current?.slots?.length === 0 && (
        <p role="status" className={`mt-5 ${muted}`}>
          Aucun créneau libre sur ces 7 jours.
        </p>
      )}
      {groupByDay(current?.slots ?? []).map(([day, slots]) => (
        <div key={day} className="mt-6 border-t border-[#DCEBE8] pt-5">
          <h3 className="text-lg font-bold first-letter:uppercase">{day}</h3>
          <SlotList
            label="Matin"
            slots={slots.filter((slot) => !isAfternoon(slot))}
          />
          <SlotList label="Après-midi" slots={slots.filter(isAfternoon)} />
        </div>
      ))}
    </section>
  );
}

const isAfternoon = (slot: Slot) =>
  Number(hourFormat.format(new Date(slot.startsAt))) >= 12;

function SlotList({ label, slots }: { label: string; slots: Slot[] }) {
  if (slots.length === 0) return null;
  return (
    <div className="mt-3">
      <h4 className={`font-semibold ${muted}`}>{label}</h4>
      <ul className="mt-2 flex flex-wrap gap-2">
        {slots.map((slot) => (
          <li
            key={slot.startsAt}
            className="rounded-xl bg-[#E6F5F1] px-4 py-2 font-semibold tabular-nums text-[#0B5750]"
          >
            {timeFormat.format(new Date(slot.startsAt))}
          </li>
        ))}
      </ul>
    </div>
  );
}
