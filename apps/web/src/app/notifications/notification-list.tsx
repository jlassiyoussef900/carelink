"use client";

import Link from "next/link";
import { useState } from "react";
import { LoadProblem } from "@/components/load-problem";
import { NOTIFICATIONS_READ } from "@/components/notifications-link";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import {
  badNotice,
  card,
  link,
  muted,
  secondaryButton,
} from "@/lib/doctor-theme";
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
  family_invitation: { href: "/patient/family", text: "Répondre à l’invitation" },
  family_update: { href: "/patient/family", text: "Voir ma famille" },
};

export function NotificationList() {
  const { user } = useAuth();
  const { data, setData, failed, reload } =
    useApi<Notifications>("/notifications");
  const [busy, setBusy] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);

  if (failed) return <LoadProblem onRetry={reload} />;
  if (!data) {
    return (
      <p role="status" className="mt-8">
        Chargement de vos notifications…
      </p>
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

  return (
    <>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p role="status" className={`text-lg ${muted}`}>
          {unreadIds.length === 0
            ? "Vous avez tout lu."
            : `${unreadIds.length} non ${unreadIds.length === 1 ? "lue" : "lues"}`}
        </p>
        {notifications.length > 0 && (
          <button
            onClick={markAllRead}
            aria-disabled={busy || unreadIds.length === 0}
            className={secondaryButton}
          >
            Tout marquer comme lu
          </button>
        )}
      </div>
      {saveFailed && (
        <p role="alert" className={`mt-4 ${badNotice}`}>
          Le service ne répond pas. Réessayez dans un instant.
        </p>
      )}
      {notifications.length === 0 ? (
        <p className={`mt-6 ${card}`}>Aucune notification pour le moment.</p>
      ) : (
        <ul className={`${card} mt-6 divide-y divide-[#DCEBE8] py-0 sm:py-0`}>
          {notifications.map(
            ({
              id,
              type,
              content,
              readAt,
              createdAt,
              person,
              appointment,
              medicineId,
            }) => (
              <li key={id} className="flex items-start gap-3 py-4">
                <span
                  aria-hidden="true"
                  className={`mt-2 size-2.5 shrink-0 rounded-full ${readAt ? "" : "bg-[#0F766E]"}`}
                />
                <div className="min-w-0">
                  <p className={readAt ? "" : "font-semibold"}>
                    {!readAt && <span className="sr-only">Non lue : </span>}
                    {person && (
                      <strong>
                        Pour {person.firstName} {person.lastName} :{" "}
                      </strong>
                    )}
                    {content}
                  </p>
                  {appointment && (
                    <p className={muted}>
                      {/* Each side already knows its own name. */}
                      {user?.roles.includes("patient")
                        ? `Dr ${appointment.doctor.firstName} ${appointment.doctor.lastName}`
                        : `${appointment.patient.firstName} ${appointment.patient.lastName}, Dr ${appointment.doctor.lastName}`}
                      , {dateFormat.format(new Date(appointment.startsAt))}
                    </p>
                  )}
                  <p className={`text-sm ${muted}`}>
                    Reçue {dateFormat.format(new Date(createdAt))}
                  </p>
                  {type === "stock_back" && medicineId && (
                    <p className="mt-1">
                      <Link href={`/medicines/${medicineId}`} className={link}>
                        Voir où le trouver
                      </Link>
                    </p>
                  )}
                  {type.startsWith("clinic_") && (
                    <p className="mt-1">
                      <Link
                        href={
                          user?.roles.includes("clinic")
                            ? "/clinic"
                            : "/doctor/clinic"
                        }
                        className={link}
                      >
                        {type === "clinic_invitation"
                          ? "Répondre à l’invitation"
                          : "Ma clinique"}
                      </Link>
                    </p>
                  )}
                  {user?.roles.includes("patient") && patientLinks[type] && (
                    <p className="mt-1">
                      <Link
                        href={`${patientLinks[type].href}${person ? `?pour=${person.patientId}` : ""}`}
                        className={link}
                      >
                        {patientLinks[type].text}
                      </Link>
                    </p>
                  )}
                </div>
              </li>
            ),
          )}
        </ul>
      )}
    </>
  );
}
