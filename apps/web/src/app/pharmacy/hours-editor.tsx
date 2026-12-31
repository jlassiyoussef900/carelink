"use client";

import { useEffect, useRef, useState } from "react";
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
import type { ManagedPharmacy, PharmacyHours } from "@/lib/types";
import { WEEKDAYS } from "../pharmacies/opening";

type Range = PharmacyHours & { key: number };

const minutes = (time: string) => {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
};
/** A closing time of 00:00 means midnight at the end of the day. */
const closing = (time: string) => (time === "00:00" ? "24:00" : time);

/** The problem with these ranges, if any. */
function problemOf(ranges: Range[]) {
  for (const range of ranges) {
    if (!range.opensAt || !range.closesAt)
      return "Chaque plage a besoin de deux heures.";
    if (minutes(range.opensAt) >= minutes(closing(range.closesAt))) {
      return `${WEEKDAYS[range.weekday - 1]} : une plage ferme avant d’ouvrir. Pour une nuit, faites deux plages : jusqu’à 00:00, puis à partir de 00:00 le lendemain.`;
    }
  }
  for (const a of ranges) {
    for (const b of ranges) {
      if (
        a !== b &&
        a.weekday === b.weekday &&
        minutes(a.opensAt) < minutes(closing(b.closesAt)) &&
        minutes(b.opensAt) < minutes(closing(a.closesAt))
      ) {
        return `${WEEKDAYS[a.weekday - 1]} : deux plages se chevauchent.`;
      }
    }
  }
  return null;
}

let nextKey = 0;
const withKeys = (hours: PharmacyHours[]): Range[] =>
  hours.map((row) => ({
    ...row,
    closesAt: row.closesAt === "24:00" ? "00:00" : row.closesAt,
    key: nextKey++,
  }));

/** The week's opening hours, saved all at once. */
export function HoursEditor({
  pharmacyId,
  hours,
  onSaved,
}: {
  pharmacyId: string;
  hours: PharmacyHours[];
  onSaved: (saved: ManagedPharmacy) => void;
}) {
  const [ranges, setRanges] = useState(() => withKeys(hours));
  const [error, setError] = useState<string>();
  const [sending, setSending] = useState(false);
  const errorBox = useRef<HTMLParagraphElement>(null);
  const [focusField, setFocusField] = useState<string>();

  useEffect(() => {
    if (!focusField) return;
    document.getElementById(focusField)?.focus();
    const done = setTimeout(() => setFocusField(undefined));
    return () => clearTimeout(done);
  }, [focusField, ranges]);

  function change(key: number, part: "opensAt" | "closesAt", value: string) {
    setRanges(
      ranges.map((range) =>
        range.key === key ? { ...range, [part]: value } : range,
      ),
    );
  }

  function add(weekday: number) {
    const key = nextKey++;
    setRanges([
      ...ranges,
      { key, weekday, opensAt: "08:00", closesAt: "13:00" },
    ]);
    setFocusField(`opens-${key}`);
  }

  function remove(range: Range) {
    setRanges(ranges.filter((other) => other.key !== range.key));
    setFocusField(`add-${range.weekday}`);
  }

  function showError(message: string) {
    flushSync(() => setError(message));
    errorBox.current?.focus();
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (sending) return;
    const problem = problemOf(ranges);
    if (problem) return showError(problem);
    setSending(true);
    setError(undefined);
    try {
      const saved = await api<ManagedPharmacy>(
        `/pharmacies/${pharmacyId}/hours`,
        {
          method: "PUT",
          body: {
            hours: ranges.map(({ weekday, opensAt, closesAt }) => ({
              weekday,
              opensAt,
              closesAt: closing(closesAt),
            })),
          },
        },
      );
      setRanges(withKeys(saved.hours));
      onSaved(saved);
    } catch (caught) {
      showError(
        caught instanceof ApiError && caught.status === 401
          ? "Votre session a expiré. Reconnectez-vous."
          : caught instanceof ApiError && caught.status === 400
            ? "Ces horaires ne sont pas acceptés. Vérifiez chaque plage."
            : "Les horaires n’ont pas été enregistrés : le service ne répond pas.",
      );
    } finally {
      setSending(false);
    }
  }

  return (
    <section aria-labelledby="hours" className={card}>
      <h2 id="hours" className={cardTitle}>
        Horaires
      </h2>
      <p className={`mt-1 ${muted}`}>
        Heure de Tunis. Une fermeture à 00:00 veut dire minuit.
      </p>
      <form onSubmit={save} noValidate className="mt-4">
        {error && (
          <p
            ref={errorBox}
            tabIndex={-1}
            role="alert"
            className={`mb-4 ${badNotice}`}
          >
            {error}
          </p>
        )}
        <div className="grid gap-4">
          {WEEKDAYS.map((day, index) => {
            const weekday = index + 1;
            const ofDay = ranges.filter((range) => range.weekday === weekday);
            return (
              <fieldset
                key={day}
                className="rounded-2xl border border-[#E3E1D9] p-3"
              >
                <legend className="px-1 font-semibold">{day}</legend>
                {ofDay.length === 0 && <p className={muted}>Fermée</p>}
                <ul className="grid gap-2">
                  {ofDay.map((range) => (
                    <li
                      key={range.key}
                      className="flex flex-wrap items-end gap-2"
                    >
                      <label className="grid gap-1 text-sm font-semibold">
                        Ouverture<span className="sr-only"> {day}</span>
                        <input
                          id={`opens-${range.key}`}
                          type="time"
                          required
                          value={range.opensAt}
                          onChange={(event) =>
                            change(range.key, "opensAt", event.target.value)
                          }
                          className={`${field} font-normal`}
                        />
                      </label>
                      <label className="grid gap-1 text-sm font-semibold">
                        Fermeture<span className="sr-only"> {day}</span>
                        <input
                          type="time"
                          required
                          value={range.closesAt}
                          onChange={(event) =>
                            change(range.key, "closesAt", event.target.value)
                          }
                          className={`${field} font-normal`}
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => remove(range)}
                        className="min-h-12 rounded-xl px-3 font-semibold text-red-800 underline underline-offset-4 hover:bg-red-50"
                      >
                        Retirer
                        <span className="sr-only">
                          {" "}
                          la plage {range.opensAt} à {range.closesAt} du{" "}
                          {day.toLowerCase()}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
                <button
                  id={`add-${weekday}`}
                  type="button"
                  onClick={() => add(weekday)}
                  className="mt-2 min-h-11 rounded-xl px-2 font-semibold text-[#08513A] underline underline-offset-4 hover:bg-[#E8F1EA]"
                >
                  Ajouter une plage
                  <span className="sr-only"> le {day.toLowerCase()}</span>
                </button>
              </fieldset>
            );
          })}
        </div>
        <button
          type="submit"
          // Not `disabled`: that would drop the keyboard focus while saving.
          aria-disabled={sending}
          className={`${primaryButton} mt-4`}
        >
          {sending ? "Enregistrement…" : "Enregistrer les horaires"}
        </button>
      </form>
    </section>
  );
}
