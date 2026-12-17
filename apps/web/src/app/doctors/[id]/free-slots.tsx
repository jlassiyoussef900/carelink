"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { Slot } from "@/lib/types";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { BookSlot } from "./book-slot";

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
export function FreeSlots({
  doctorId,
  doctorName,
}: {
  doctorId: string;
  doctorName: string;
}) {
  const [week, setWeek] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ week: number; slots?: Slot[] }>();
  const { user, loading } = useAuth();
  const router = useRouter();
  const [selected, setSelected] = useState<Slot>();
  const [notice, setNotice] = useState<string>();
  const isPatient = !!user?.roles.includes("patient");

  function reload() {
    setResult(undefined);
    setAttempt((n) => n + 1);
  }

  function choose(slot: Slot) {
    if (!user) {
      router.push(`/login?next=${encodeURIComponent(`/doctors/${doctorId}`)}`);
      return;
    }
    setNotice(undefined);
    setSelected(slot);
  }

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
    <section aria-labelledby="slots-title" className="mt-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="slots-title" className="text-lg font-semibold">
          Créneaux libres
        </h2>
        <div className="flex gap-2">
          <button
            onClick={() => setWeek(week - 1)}
            disabled={week === 0}
            className={weekButton}
          >
            7 jours précédents
          </button>
          <button onClick={() => setWeek(week + 1)} className={weekButton}>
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
            className={`${weekButton} mt-3`}
          >
            Réessayer
          </button>
        </div>
      )}
      {current?.slots?.length === 0 && (
        <p className="mt-4 text-slate-700">
          Aucun créneau libre sur ces 7 jours.
        </p>
      )}
      {groupByDay(current?.slots ?? []).map(([day, slots]) => (
        <div key={day} className="mt-5">
          <h3 className="font-medium first-letter:uppercase">{day}</h3>
          <ul className="mt-2 flex flex-wrap gap-2">
            {slots.map((slot) => (
              <li key={slot.startsAt}>
                {loading || (user && !isPatient) ? (
                  <span className={slotLabel}>
                    {timeFormat.format(new Date(slot.startsAt))}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => choose(slot)}
                    aria-pressed={selected?.startsAt === slot.startsAt}
                    className={slotButton}
                  >
                    {timeFormat.format(new Date(slot.startsAt))}
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      ))}
      {user && !isPatient && (
        <p className="mt-4 text-sm text-slate-700">
          Seuls les patients peuvent prendre rendez-vous.
        </p>
      )}
      {notice && (
        <p
          role="status"
          className="mt-6 rounded-lg bg-green-50 p-3 text-green-800"
        >
          {notice}
        </p>
      )}
      {selected && (
        <BookSlot
          key={selected.startsAt}
          doctorId={doctorId}
          doctorName={doctorName}
          slot={selected}
          onCancel={() => setSelected(undefined)}
          onBooked={() => {
            setSelected(undefined);
            setNotice(
              `Demande envoyée. Le Dr ${doctorName} doit la confirmer.`,
            );
            reload();
          }}
          onTaken={reload}
        />
      )}
    </section>
  );
}

const weekButton =
  "rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium hover:bg-slate-50 disabled:opacity-50";
const slotLabel =
  "inline-block rounded-lg bg-teal-50 px-3 py-1.5 tabular-nums text-teal-900";
const slotButton =
  "rounded-lg bg-teal-50 px-3 py-1.5 tabular-nums text-teal-900 hover:bg-teal-100 focus:outline-none focus:ring-2 focus:ring-teal-700 aria-pressed:bg-teal-700 aria-pressed:text-white";
