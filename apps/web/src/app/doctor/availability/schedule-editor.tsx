"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { api, ApiError } from "@/lib/api";
import {
  badNotice,
  card,
  dangerButton,
  field,
  link,
  muted,
  primaryButton,
  secondaryButton,
  waitNotice,
} from "@/lib/doctor-theme";
import type { Schedule } from "@/lib/types";

const weekdays = [
  "Lundi",
  "Mardi",
  "Mercredi",
  "Jeudi",
  "Vendredi",
  "Samedi",
  "Dimanche",
];

/** A period being edited. Times are "HH:MM", or "" while one is being typed. */
type Row = { key: string; weekday: number; start: string; end: string };

const DAY_MINUTES = 24 * 60;

/** Midnight at the end of the day becomes 00:00. */
const toTime = (minute: number) =>
  `${String(Math.floor(minute / 60) % 24).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`;

const toMinute = (time: string) => {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
};

/** A time field has no 24:00, so an end at 00:00 means midnight that night. */
const toEndMinute = (time: string) => toMinute(time) || DAY_MINUTES;

/** The first problem to show the doctor, or null. The API checks again. */
function findProblem(rows: Row[], slotMinutes: number): string | null {
  for (const row of rows) {
    const day = weekdays[row.weekday - 1];
    if (!row.start || !row.end) {
      return `${day} : indiquez une heure de début et une heure de fin.`;
    }
    const length = toEndMinute(row.end) - toMinute(row.start);
    if (length <= 0) return `${day} : la fin doit être après le début.`;
    if (length < slotMinutes) {
      return `${day} : une plage est plus courte qu’un rendez-vous.`;
    }
    const overlaps = rows.some(
      (other) =>
        other.key !== row.key &&
        other.weekday === row.weekday &&
        toMinute(other.start) < toEndMinute(row.end) &&
        toMinute(row.start) < toEndMinute(other.end),
    );
    if (overlaps) return `${day} : deux plages se chevauchent.`;
  }
  return null;
}

function explain(error: unknown): string {
  switch (error instanceof ApiError && error.status) {
    case 400:
      return "Ces horaires ne sont pas valides. Vérifiez les heures et réessayez.";
    case 401:
      return "Votre session a expiré. Reconnectez-vous.";
    default:
      return "Le service ne répond pas. Réessayez dans un instant.";
  }
}

export function ScheduleEditor() {
  const [schedule, setSchedule] = useState<Schedule>();
  const [loadError, setLoadError] = useState<unknown>();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let ignore = false;
    api<Schedule>("/doctors/me/availability").then(
      (loaded) => !ignore && setSchedule(loaded),
      (error) => !ignore && setLoadError(error),
    );
    return () => {
      ignore = true;
    };
  }, [attempt]);

  if (loadError instanceof ApiError && loadError.status === 404) {
    return (
      <p className={`mt-8 ${waitNotice}`}>
        Remplissez d’abord{" "}
        <Link href="/doctor/profile" className={link}>
          votre profil
        </Link>
        .
      </p>
    );
  }
  if (loadError) {
    return (
      <div role="alert" className="mt-8">
        <p>{explain(loadError)}</p>
        <button
          onClick={() => {
            setLoadError(undefined);
            setAttempt(attempt + 1);
          }}
          className={`${primaryButton} mt-4`}
        >
          Réessayer
        </button>
      </div>
    );
  }
  if (!schedule) {
    return (
      <p role="status" className="mt-8">
        Chargement de vos horaires…
      </p>
    );
  }
  return <ScheduleForm initial={schedule} />;
}

function ScheduleForm({ initial }: { initial: Schedule }) {
  const [slotMinutes, setSlotMinutes] = useState(initial.slotMinutes);
  const [rows, setRows] = useState<Row[]>(() =>
    initial.periods.map((period) => ({
      key: crypto.randomUUID(),
      weekday: period.weekday,
      start: toTime(period.startMinute),
      end: toTime(period.endMinute),
    })),
  );
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const addButtons = useRef<Record<number, HTMLButtonElement | null>>({});

  function change(next: Row[]) {
    setRows(next);
    setSaved(false);
    setError(null);
  }

  function update(key: string, values: Partial<Row>) {
    change(rows.map((row) => (row.key === key ? { ...row, ...values } : row)));
  }

  function add(weekday: number) {
    // Suggest the morning first, then the afternoon.
    const isFirst = !rows.some((row) => row.weekday === weekday);
    const [start, end] = isFirst ? ["09:00", "12:00"] : ["14:00", "17:00"];
    change([...rows, { key: crypto.randomUUID(), weekday, start, end }]);
  }

  function remove(row: Row) {
    change(rows.filter((other) => other.key !== row.key));
    // The button that was pressed disappears: keep the keyboard on this day.
    addButtons.current[row.weekday]?.focus();
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (saving) return;
    const problem = findProblem(rows, slotMinutes);
    setError(problem);
    setSaved(false);
    if (problem) return;

    setSaving(true);
    try {
      await api<Schedule>("/doctors/me/availability", {
        method: "PUT",
        body: {
          slotMinutes,
          periods: rows.map((row) => ({
            weekday: row.weekday,
            startMinute: toMinute(row.start),
            endMinute: toEndMinute(row.end),
          })),
        },
      });
      setSaved(true);
    } catch (caught) {
      setError(explain(caught));
    } finally {
      setSaving(false);
    }
  }

  // Keeps a length that was set through the API and isn't in the usual list.
  const lengths = [...new Set([15, 20, 30, 45, 60, slotMinutes])].sort(
    (a, b) => a - b,
  );

  return (
    <form onSubmit={save} noValidate className={`${card} mt-8`}>
      <label htmlFor="slotMinutes" className="font-semibold">
        Durée d’un rendez-vous
      </label>
      <select
        id="slotMinutes"
        value={slotMinutes}
        onChange={(event) => {
          setSlotMinutes(Number(event.target.value));
          change(rows);
        }}
        className={`${field} mt-1.5 block`}
      >
        {lengths.map((length) => (
          <option key={length} value={length}>
            {length} minutes
          </option>
        ))}
      </select>

      <div className="mt-6 divide-y divide-[#E3E1D9] border-y border-[#E3E1D9]">
        {weekdays.map((day, index) => {
          const weekday = index + 1;
          const dayRows = rows.filter((row) => row.weekday === weekday);
          return (
            <fieldset
              key={day}
              className="flex min-w-0 flex-col gap-3 py-4 sm:flex-row sm:gap-5"
            >
              <legend className="float-left w-24 pt-3 font-semibold">{day}</legend>
              <div className="min-w-0 flex-1 space-y-3">
                {dayRows.length === 0 && (
                  <p className={`py-3 ${muted}`}>Fermé</p>
                )}
                {dayRows.map((row) => (
                  <div key={row.key} className="flex flex-wrap items-center gap-2">
                    <input
                      type="time"
                      aria-label={`${day}, début`}
                      value={row.start}
                      onChange={(event) =>
                        update(row.key, { start: event.target.value })
                      }
                      className={timeStyle}
                    />
                    <span>à</span>
                    <input
                      type="time"
                      aria-label={`${day}, fin`}
                      value={row.end}
                      onChange={(event) =>
                        update(row.key, { end: event.target.value })
                      }
                      className={timeStyle}
                    />
                    <button
                      type="button"
                      aria-label={`Retirer ${day} de ${row.start} à ${row.end}`}
                      onClick={() => remove(row)}
                      className={dangerButton}
                    >
                      Retirer
                    </button>
                  </div>
                ))}
              </div>
              <button
                type="button"
                ref={(element) => {
                  addButtons.current[weekday] = element;
                }}
                onClick={() => add(weekday)}
                aria-label={`Ajouter une plage le ${day.toLowerCase()}`}
                className={`${secondaryButton} self-start`}
              >
                Ajouter
              </button>
            </fieldset>
          );
        })}
      </div>

      {error && (
        <p role="alert" className={`mt-6 ${badNotice}`}>
          {error}
        </p>
      )}
      <div className="mt-6 flex flex-wrap items-center gap-4">
        <button aria-disabled={saving} className={primaryButton}>
          {saving ? "Enregistrement…" : "Enregistrer"}
        </button>
        <p role="status">{saved && "Horaires enregistrés."}</p>
      </div>
    </form>
  );
}

const timeStyle = `${field} min-w-0`;
