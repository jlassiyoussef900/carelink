"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import {
  card,
  cardTitle,
  goodNotice,
  link,
  muted,
  secondaryButton,
} from "@/lib/doctor-theme";
import type { FamilyLink, Slot } from "@/lib/types";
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
  /** Who the last request was for, if it wasn't the user. */
  const [bookedFor, setBookedFor] = useState<FamilyLink>();
  const heading = useRef<HTMLHeadingElement>(null);
  const status = useRef<HTMLParagraphElement>(null);
  const chosenButton = useRef<HTMLButtonElement>(null);
  const isPatient = !!user?.roles.includes("patient");

  function reload() {
    setResult(undefined);
    setAttempt((n) => n + 1);
  }

  function showWeek(next: number) {
    setWeek(Math.max(0, next));
    setSelected(undefined);
    setNotice(undefined);
  }

  function choose(slot: Slot, button: HTMLButtonElement) {
    if (!user) {
      router.push(`/login?next=${encodeURIComponent(`/doctors/${doctorId}`)}`);
      return;
    }
    chosenButton.current = button;
    setNotice(undefined);
    setSelected(slot);
  }

  // The box disappears, so the keyboard needs a place to go back to.
  function cancel() {
    const button = chosenButton.current;
    (button?.isConnected ? button : heading.current)?.focus();
    setSelected(undefined);
  }

  function booked(person?: FamilyLink) {
    status.current?.focus();
    setSelected(undefined);
    setBookedFor(person);
    setNotice(
      `Demande envoyée${person ? ` pour ${person.firstName} ${person.lastName}` : ""}. Le Dr ${doctorName} doit la confirmer.`,
    );
    reload();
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
  const choice = {
    selected,
    // Visitors can choose a time too: that leads them to the login page.
    onChoose: loading || (user && !isPatient) ? undefined : choose,
  };

  return (
    <section aria-labelledby="slots-title" className={`${card} lg:col-span-2`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2
          id="slots-title"
          ref={heading}
          tabIndex={-1}
          className={cardTitle}
        >
          Créneaux libres
        </h2>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => showWeek(week - 1)}
            aria-disabled={week === 0}
            className={secondaryButton}
          >
            7 jours précédents
          </button>
          <button
            onClick={() => showWeek(week + 1)}
            className={secondaryButton}
          >
            7 jours suivants
          </button>
        </div>
      </div>

      {/* Always on the page: screen readers only announce changes inside it. */}
      <p
        role="status"
        ref={status}
        tabIndex={-1}
        className={notice && `mt-5 ${goodNotice}`}
      >
        {notice}
        {notice && (
          <>
            {" "}
            <Link
              href={`/patient/appointments${bookedFor ? `?pour=${bookedFor.patientId}` : ""}`}
              className={link}
            >
              {bookedFor ? "Voir ses rendez-vous" : "Voir mes rendez-vous"}
            </Link>
          </>
        )}
      </p>
      {user && !isPatient && (
        <p className={`mt-4 ${muted}`}>
          Seuls les patients peuvent prendre rendez-vous.
        </p>
      )}

      {!current && (
        <p role="status" className="mt-4">
          Chargement des créneaux…
        </p>
      )}
      {current && !current.slots && (
        <div role="alert" className="mt-4">
          <p>Les créneaux ne s’affichent pas. Réessayez dans un instant.</p>
          <button
            onClick={reload}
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
        <div key={day} className="mt-6 border-t border-[#E3E1D9] pt-5">
          <h3 className="text-lg font-bold first-letter:uppercase">{day}</h3>
          <SlotList
            label="Matin"
            slots={slots.filter((slot) => !isAfternoon(slot))}
            {...choice}
          />
          <SlotList
            label="Après-midi"
            slots={slots.filter(isAfternoon)}
            {...choice}
          />
        </div>
      ))}
      {selected && (
        <BookSlot
          key={selected.startsAt}
          doctorId={doctorId}
          doctorName={doctorName}
          slot={selected}
          onCancel={cancel}
          onBooked={booked}
          onTaken={reload}
        />
      )}
    </section>
  );
}

const isAfternoon = (slot: Slot) =>
  Number(hourFormat.format(new Date(slot.startsAt))) >= 12;

function SlotList({
  label,
  slots,
  selected,
  onChoose,
}: {
  label: string;
  slots: Slot[];
  selected?: Slot;
  /** Left out when this user can't book: the times are then only shown. */
  onChoose?: (slot: Slot, button: HTMLButtonElement) => void;
}) {
  if (slots.length === 0) return null;
  return (
    <div className="mt-3">
      <h4 className={`font-semibold ${muted}`}>{label}</h4>
      <ul className="mt-2 flex flex-wrap gap-2">
        {slots.map((slot) => (
          <li key={slot.startsAt}>
            {onChoose ? (
              <button
                type="button"
                onClick={(event) => onChoose(slot, event.currentTarget)}
                aria-pressed={selected?.startsAt === slot.startsAt}
                className={`${slotStyle} min-h-11 border border-[#0B6E4F] hover:bg-[#D9EBDF] aria-pressed:bg-[#0B6E4F] aria-pressed:text-white`}
              >
                {timeFormat.format(new Date(slot.startsAt))}
              </button>
            ) : (
              <span className={`${slotStyle} inline-block`}>
                {timeFormat.format(new Date(slot.startsAt))}
              </span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

const slotStyle =
  "rounded-xl bg-[#E8F1EA] px-4 py-2 font-semibold tabular-nums text-[#08513A]";
