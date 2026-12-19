"use client";

import { useState } from "react";
import { link, muted } from "@/lib/doctor-theme";

export type DayCount = { day: string; count: number };

const utc = { timeZone: "UTC" } as const;
const shortDay = new Intl.DateTimeFormat("fr-FR", {
  ...utc,
  day: "numeric",
  month: "short",
});
const longDay = new Intl.DateTimeFormat("fr-FR", {
  ...utc,
  weekday: "long",
  day: "numeric",
  month: "long",
});
const date = (day: string) => new Date(`${day}T00:00:00Z`);

/**
 * One bar per day. The chart is for the eyes; the table below it has the same
 * numbers, for the keyboard and screen readers.
 */
export function DayChart({ days }: { days: DayCount[] }) {
  const [over, setOver] = useState<number>();
  const highest = Math.max(...days.map(({ count }) => count));
  // An even top, so that the line in the middle is a whole number.
  const top = highest === 1 ? 1 : highest + (highest % 2);
  const lines = top === 1 ? [1, 0] : [top, top / 2, 0];
  const ends = [0, Math.floor((days.length - 1) / 2), days.length - 1];
  const shown = over === undefined ? undefined : days[over];
  const place = over === undefined ? 0 : (over / (days.length - 1)) * 100;

  return (
    <figure className="mt-6">
      <figcaption className="font-semibold">Rendez-vous par jour</figcaption>
      <div aria-hidden className="mt-9 flex gap-2">
        <div
          className={`relative h-44 w-7 shrink-0 text-right text-sm tabular-nums ${muted}`}
        >
          {lines.map((line) => (
            <span
              key={line}
              className="absolute right-0 translate-y-1/2"
              style={{ bottom: `${(line / top) * 100}%` }}
            >
              {line}
            </span>
          ))}
        </div>
        <div className="min-w-0 flex-1">
          <div
            className="relative h-44"
            onPointerLeave={() => setOver(undefined)}
          >
            {lines.map((line) => (
              <span
                key={line}
                className="absolute inset-x-0 border-t border-[#DCEBE8]"
                style={{ bottom: `${(line / top) * 100}%` }}
              />
            ))}
            <div className="absolute inset-0 flex">
              {days.map(({ day, count }, i) => (
                // The whole column answers, not only the bar.
                <span
                  key={day}
                  data-day={day}
                  onPointerEnter={() => setOver(i)}
                  onPointerDown={() => setOver(i)}
                  className={`flex min-w-0 flex-1 items-end justify-center ${days.length > 31 ? "px-[0.5px]" : "px-px"}`}
                >
                  <span
                    className={`w-full max-w-6 ${days.length > 31 ? "rounded-t-[1px]" : "rounded-t"} ${over === i ? "bg-[#0B5750]" : "bg-[#0F766E]"}`}
                    style={{ height: `${(count / top) * 100}%` }}
                  />
                </span>
              ))}
            </div>
            {shown && (
              <span
                data-tooltip
                className="pointer-events-none absolute bottom-full mb-1 rounded-lg bg-[#12302D] px-2.5 py-1 text-sm whitespace-nowrap text-white"
                style={{
                  left: `${place}%`,
                  transform: `translateX(-${place}%)`,
                }}
              >
                <strong>{shown.count}</strong> ·{" "}
                {longDay.format(date(shown.day))}
              </span>
            )}
          </div>
          <div className={`mt-2 flex justify-between text-sm ${muted}`}>
            {ends.map((i) => (
              <span key={i}>{shortDay.format(date(days[i].day))}</span>
            ))}
          </div>
        </div>
      </div>
      <details className="mt-3">
        <summary className={`${link} inline-block cursor-pointer py-2`}>
          Voir les chiffres par jour
        </summary>
        <table className="mt-2 w-full max-w-md text-left">
          <thead>
            <tr className="border-b border-[#DCEBE8]">
              <th scope="col" className="py-2">
                Jour
              </th>
              <th scope="col" className="py-2 text-right">
                Rendez-vous
              </th>
            </tr>
          </thead>
          <tbody>
            {days
              .filter(({ count }) => count > 0)
              .map(({ day, count }) => (
                <tr key={day} className="border-b border-[#DCEBE8]">
                  <th scope="row" className="py-2 font-normal">
                    {longDay.format(date(day))}
                  </th>
                  <td className="py-2 text-right tabular-nums">{count}</td>
                </tr>
              ))}
          </tbody>
        </table>
        <p className={`mt-2 text-sm ${muted}`}>
          Les jours sans rendez-vous ne sont pas dans ce tableau.
        </p>
      </details>
    </figure>
  );
}
