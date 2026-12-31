"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon, type IconName } from "@/components/icons";
import { LoadProblem } from "@/components/load-problem";
import { NOTIFICATIONS_READ } from "@/components/notifications-link";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { badNotice, muted, secondaryButton, title } from "@/lib/doctor-theme";
import type { Notifications } from "@/lib/types";
import { useApi } from "@/lib/use-api";

const dateFormat = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "Africa/Tunis",
  weekday: "long",
  day: "numeric",
  month: "long",
  hour: "2-digit",
  minute: "2-digit",
});

const timeZone = "Africa/Tunis";
const timeFormat = new Intl.DateTimeFormat("fr-FR", {
  timeZone,
  hour: "2-digit",
  minute: "2-digit",
});
const dayKey = new Intl.DateTimeFormat("fr-CA", { timeZone });
const dayName = new Intl.DateTimeFormat("fr-FR", {
  timeZone,
  weekday: "long",
  day: "numeric",
  month: "long",
});

/** "Aujourd’hui", "Hier", or the day, in Tunis. */
function groupByDay<T extends { createdAt: string }>(items: T[]) {
  const today = dayKey.format(new Date());
  const yesterday = dayKey.format(new Date(Date.now() - 86_400_000));
  const days: { day: string; items: T[] }[] = [];
  for (const item of items) {
    const date = new Date(item.createdAt);
    const key = dayKey.format(date);
    const day =
      key === today
        ? "Aujourd’hui"
        : key === yesterday
          ? "Hier"
          : dayName.format(date);
    const last = days.at(-1);
    if (last?.day === day) last.items.push(item);
    else days.push({ day, items: [item] });
  }
  return days;
}

const tones = {
  green: "bg-[#D9EBDF] text-[#08513A]",
  warm: "bg-[#F7DCCB] text-[#5E2412]",
  amber: "bg-[#FDEDC0] text-[#5C4300]",
  blue: "bg-[#DFE7F1] text-[#1F3F6B]",
  plain: "bg-[#ECEBE6] text-[#4A5753]",
};
type Look = { label: string; icon: IconName; tone: keyof typeof tones };
const fallback: Look = { label: "Information", icon: "bell", tone: "plain" };

/** A short title and an icon for each kind of notice. */
const looks: Record<string, Look> = {
  appointment_requested: {
    label: "Nouvelle demande",
    icon: "calendar",
    tone: "green",
  },
  appointment_confirmed: {
    label: "Rendez-vous confirmé",
    icon: "check",
    tone: "green",
  },
  appointment_cancelled: {
    label: "Rendez-vous annulé",
    icon: "close",
    tone: "plain",
  },
  appointment_rescheduled: {
    label: "Rendez-vous déplacé",
    icon: "calendar",
    tone: "blue",
  },
  appointment_reminder: {
    label: "Rappel de rendez-vous",
    icon: "bell",
    tone: "green",
  },
  doctor_verified: { label: "Profil vérifié", icon: "check", tone: "green" },
  doctor_rejected: { label: "Profil refusé", icon: "close", tone: "plain" },
  treatment_reminder: {
    label: "Prise de médicament",
    icon: "pill",
    tone: "warm",
  },
  treatment_refill: { label: "Bientôt fini", icon: "alert", tone: "amber" },
  queue_next: { label: "Salle d’attente", icon: "clock", tone: "warm" },
  queue_turn: { label: "C’est votre tour", icon: "clock", tone: "warm" },
  slot_freed: { label: "Créneau libéré", icon: "calendar", tone: "blue" },
  family_invitation: {
    label: "Invitation de la famille",
    icon: "family",
    tone: "blue",
  },
  family_update: { label: "Famille", icon: "family", tone: "blue" },
  lab_result: { label: "Résultat d’analyse", icon: "document", tone: "blue" },
  clinic_invitation: {
    label: "Invitation d’une clinique",
    icon: "bell",
    tone: "green",
  },
  clinic_update: { label: "Clinique", icon: "bell", tone: "plain" },
  stock_back: {
    label: "Médicament de retour",
    icon: "pharmacy",
    tone: "green",
  },
};

/** Where a patient can act on a notice. */
const patientLinks: Record<string, { href: string; text: string }> = {
  appointment_reminder: {
    href: "/patient/appointments",
    text: "Mes rendez-vous",
  },
  lab_result: {
    href: "/patient/documents",
    text: "Voir mes documents",
  },
  slot_freed: {
    href: "/patient/appointments",
    text: "Déplacer mon rendez-vous",
  },
  queue_next: {
    href: "/patient/waiting-room",
    text: "Voir la salle d’attente",
  },
  queue_turn: {
    href: "/patient/waiting-room",
    text: "Voir la salle d’attente",
  },
  treatment_reminder: { href: "/patient/treatments", text: "Mes traitements" },
  treatment_refill: { href: "/patient/treatments", text: "Mes traitements" },
  family_invitation: {
    href: "/patient/family",
    text: "Répondre à l’invitation",
  },
  family_update: { href: "/patient/family", text: "Voir ma famille" },
};

export function NotificationList() {
  const { user } = useAuth();
  const { data, setData, failed, reload } =
    useApi<Notifications>("/notifications");
  const [busy, setBusy] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [onlyUnread, setOnlyUnread] = useState(false);

  if (failed) return <LoadProblem onRetry={reload} />;
  if (!data) {
    return (
      <div className="mt-8">
        <p role="status" className="sr-only">
          Chargement de vos notifications…
        </p>
        <ul aria-hidden="true" className="space-y-2">
          {[0, 1, 2, 3].map((n) => (
            <li
              key={n}
              className="flex gap-4 rounded-[20px] border border-[#E3E1D9] bg-white p-5"
            >
              <span className="shimmer size-11 shrink-0 rounded-full bg-[#ECEBE6]" />
              <span className="flex-1 space-y-3">
                <span className="shimmer block h-4 w-1/3 rounded-full bg-[#ECEBE6]" />
                <span className="shimmer block h-4 w-4/5 rounded-full bg-[#ECEBE6]" />
              </span>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  const { notifications } = data;
  const unreadIds = notifications
    .filter(({ readAt }) => !readAt)
    .map(({ id }) => id);

  async function markAllRead() {
    if (busy || unreadIds.length === 0) return;
    setBusy(true);
    setSaveFailed(false);
    try {
      await api("/notifications/read", {
        method: "POST",
        body: { ids: unreadIds },
      });
      // The number in the header.
      window.dispatchEvent(new Event(NOTIFICATIONS_READ));
      const readAt = new Date().toISOString();
      setData({
        unread: 0,
        notifications: notifications.map((one) => ({
          ...one,
          readAt: one.readAt ?? readAt,
        })),
      });
    } catch {
      setSaveFailed(true);
    } finally {
      setBusy(false);
    }
  }

  const shown = onlyUnread
    ? notifications.filter(({ readAt }) => !readAt)
    : notifications;
  const days = groupByDay(shown);
  const filter = (unread: boolean, label: string, count: number) => (
    <button
      type="button"
      aria-pressed={onlyUnread === unread}
      onClick={() => setOnlyUnread(unread)}
      className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full px-4 font-medium text-[#4A5753] transition-colors hover:text-[#0F1E1B] aria-pressed:bg-[#0F1E1B] aria-pressed:text-white"
    >
      {label}
      <span className="rounded-full bg-black/8 px-2 text-sm tabular-nums">
        {count}
      </span>
    </button>
  );

  return (
    <>
      <p role="status" className={`mt-2 text-lg ${muted}`}>
        {unreadIds.length === 0
          ? "Vous avez tout lu."
          : `${unreadIds.length} non ${unreadIds.length === 1 ? "lue" : "lues"}`}
      </p>
      {notifications.length > 0 && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-b border-[#E3E1D9] pb-4">
          <div
            role="group"
            aria-label="Afficher"
            className="flex gap-1 rounded-full bg-white p-1 ring-1 ring-[#E3E1D9]"
          >
            {filter(false, "Toutes", notifications.length)}
            {filter(true, "Non lues", unreadIds.length)}
          </div>
          <button
            type="button"
            onClick={markAllRead}
            aria-disabled={busy || unreadIds.length === 0}
            className={secondaryButton}
          >
            <Icon name="check" className="size-5" />
            Tout marquer comme lu
          </button>
        </div>
      )}
      {saveFailed && (
        <p role="alert" className={`mt-4 ${badNotice}`}>
          Le service ne répond pas. Réessayez dans un instant.
        </p>
      )}
      {shown.length === 0 ? (
        <div className="mt-10 flex flex-col items-center text-center">
          <span className="grid size-20 place-items-center rounded-full bg-[#D9EBDF] text-[#08513A]">
            <Icon name="bell" className="size-9" />
          </span>
          <p className={`${title} mt-5 text-3xl`}>
            {notifications.length === 0
              ? "Aucune notification pour le moment"
              : "Vous avez tout lu"}
          </p>
          <p className={`mt-2 max-w-sm ${muted}`}>
            Rappels, confirmations et résultats arrivent ici dès qu’il se passe
            quelque chose.
          </p>
        </div>
      ) : (
        days.map(({ day, items }) => (
          <section key={day} aria-label={day} className="mt-8">
            <h2 className="text-sm font-medium tracking-wide text-[#4A5753] uppercase">
              {day}
            </h2>
            <ul className="mt-3 space-y-2">
              {items.map(
                ({
                  id,
                  type,
                  content,
                  readAt,
                  createdAt,
                  person,
                  appointment,
                  medicineId,
                }) => {
                  const look = looks[type] ?? fallback;
                  const action =
                    type === "stock_back" && medicineId
                      ? {
                          href: `/medicines/${medicineId}`,
                          text: "Voir où le trouver",
                        }
                      : type.startsWith("clinic_")
                        ? {
                            href: user?.roles.includes("clinic")
                              ? "/clinic"
                              : "/doctor/clinic",
                            text:
                              type === "clinic_invitation"
                                ? "Répondre à l’invitation"
                                : "Ma clinique",
                          }
                        : user?.roles.includes("patient") && patientLinks[type]
                          ? {
                              href: `${patientLinks[type].href}${person ? `?pour=${person.patientId}` : ""}`,
                              text: patientLinks[type].text,
                            }
                          : null;
                  return (
                    <li
                      key={id}
                      className={`relative flex gap-4 rounded-[20px] border p-4 transition-colors duration-500 sm:p-5 ${
                        readAt
                          ? "border-transparent bg-transparent"
                          : "border-[#E3E1D9] bg-white"
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`grid size-11 shrink-0 place-items-center rounded-full ${tones[look.tone]}`}
                      >
                        <Icon name={look.icon} className="size-5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                          <p className="font-medium">
                            {!readAt && (
                              <span className="sr-only">Non lue : </span>
                            )}
                            {look.label}
                            {person && (
                              <span className="text-[#4A5753]">
                                {" "}
                                · pour {person.firstName}
                              </span>
                            )}
                          </p>
                          <p
                            className={`flex items-center gap-2 text-sm tabular-nums ${muted}`}
                          >
                            {!readAt && (
                              <span className="inline-flex items-center gap-1 font-medium text-[#08513A]">
                                <span
                                  aria-hidden="true"
                                  className="size-2 rounded-full bg-[#0B6E4F]"
                                />
                                Nouveau
                              </span>
                            )}
                            <time dateTime={createdAt}>
                              {timeFormat.format(new Date(createdAt))}
                            </time>
                          </p>
                        </div>
                        <p className="mt-1 text-[#2C3A36]">{content}</p>
                        {appointment && (
                          <p
                            className={`mt-2 flex items-center gap-1.5 text-sm ${muted}`}
                          >
                            <Icon name="calendar" className="size-4 shrink-0" />
                            {/* Each side already knows its own name. */}
                            {user?.roles.includes("patient")
                              ? `Dr ${appointment.doctor.firstName} ${appointment.doctor.lastName}`
                              : `${appointment.patient.firstName} ${appointment.patient.lastName}, Dr ${appointment.doctor.lastName}`}
                            ,{" "}
                            {dateFormat.format(new Date(appointment.startsAt))}
                          </p>
                        )}
                        {action && (
                          <Link
                            href={action.href}
                            className="group mt-3 inline-flex min-h-11 items-center gap-1 rounded-full bg-[#E8F1EA] px-4 font-medium text-[#08513A] transition-colors hover:bg-[#D9EBDF]"
                          >
                            {action.text}
                            <Icon
                              name="chevron"
                              className="size-4 -rotate-90 transition-transform group-hover:translate-x-0.5"
                            />
                          </Link>
                        )}
                      </div>
                    </li>
                  );
                },
              )}
            </ul>
          </section>
        ))
      )}
    </>
  );
}
