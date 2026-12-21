"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Greeting } from "@/components/greeting";
import { Icon, type IconName } from "@/components/icons";
import { PageIntro } from "@/components/page-intro";
import { card, cardTitle, muted, waitNotice } from "@/lib/doctor-theme";
import { photos } from "@/lib/photos";
import type {
  Notifications,
  PatientAppointments,
  Treatments,
  WaitingRooms,
} from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { LatestNotifications } from "./latest-notifications";
import { NextAppointment } from "./next-appointment";
import { QueuePlaces } from "./queue-places";
import { TodayDoses } from "./today-doses";

const todayFormat = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "Africa/Tunis",
  weekday: "long",
  day: "numeric",
  month: "long",
});

const shortcuts: { href: string; text: string; icon: IconName }[] = [
  { href: "/patient/record", text: "Dossier médical", icon: "record" },
  { href: "/patient/documents", text: "Documents", icon: "document" },
  { href: "/patient/family", text: "Famille", icon: "family" },
  { href: "/medicines", text: "Médicaments", icon: "pill" },
  { href: "/pharmacies", text: "Pharmacies", icon: "pharmacy" },
  { href: "/urgence", text: "Urgence : 190, 198, 197", icon: "phone" },
];

/** The patient's day. Each part loads, and can fail, on its own. */
export function PatientHome() {
  const [now, setNow] = useState(() => new Date());
  const rooms = useApi<WaitingRooms>("/patients/me/waiting-room");
  const appointments = useApi<PatientAppointments>("/patients/me/appointments");
  const treatments = useApi<Treatments>("/treatments");
  const notifications = useApi<Notifications>("/notifications");

  // The place in the queue, the doses and the day change while the page is open.
  const reloads = [rooms.reload, appointments.reload, treatments.reload];
  useEffect(() => {
    const every = setInterval(() => {
      setNow(new Date());
      for (const reload of reloads) reload();
    }, 30_000);
    return () => clearInterval(every);
  });

  // What is on the page may be old. A part without any data says so itself.
  const outdated =
    rooms.failed ||
    [appointments, treatments].some(({ data, failed }) => data && failed);

  return (
    <>
      <PageIntro photo={photos.sidiBouSaid}>
        <Greeting />
        <p className={`mt-1 text-lg first-letter:uppercase ${muted}`}>
          {todayFormat.format(now)}
        </p>
      </PageIntro>

      {outdated && (
        <p role="alert" className={`mt-6 ${waitNotice}`}>
          Le service ne répond pas : cette page n’est peut-être plus à jour.
        </p>
      )}
      {rooms.data && <QueuePlaces places={rooms.data.items} />}

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[3fr_2fr]">
        <div className="grid min-w-0 gap-6">
          <NextAppointment {...appointments} now={now} />
          <TodayDoses {...treatments} />
        </div>
        <div className="grid min-w-0 gap-6">
          <LatestNotifications {...notifications} />
          <section aria-labelledby="shortcuts-title" className={card}>
            <h2 id="shortcuts-title" className={cardTitle}>
              Accès rapide
            </h2>
            <ul className="mt-3">
              {shortcuts.map(({ href, text, icon }) => (
                <li key={href}>
                  <Link
                    href={href}
                    className="-mx-2 flex min-h-12 items-center gap-3 rounded-[14px] px-2 font-semibold hover:bg-[#E8F1EA]"
                  >
                    <Icon name={icon} className="size-6 text-[#0B6E4F]" />
                    {text}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </>
  );
}
