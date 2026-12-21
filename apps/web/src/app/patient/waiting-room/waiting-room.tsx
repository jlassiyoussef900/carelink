"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Icon } from "@/components/icons";
import { LoadProblem } from "@/components/load-problem";
import {
  card,
  cardTitle,
  link,
  muted,
  title,
  waitNotice,
  warm,
} from "@/lib/doctor-theme";
import { usePersonHref } from "@/lib/acting-for";
import type { WaitingRoomPlace, WaitingRooms } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { QueueLine } from "./queue-line";

const timeFormat = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "Africa/Tunis",
  hour: "2-digit",
  minute: "2-digit",
});
const time = (iso: string) => timeFormat.format(new Date(iso));
const doctorOf = (place: WaitingRoomPlace) =>
  `Dr ${place.doctor.firstName} ${place.doctor.lastName}`;

/** "1er", "2e", "3e"… */
const ordinal = (position: number) => (position === 1 ? "1er" : `${position}e`);

/** One sentence for screen readers, said again only when it changes. */
function summary(place: WaitingRoomPlace) {
  if (place.yourTurn) return `C’est votre tour chez le ${doctorOf(place)}.`;
  if (place.ahead === 0)
    return `Vous êtes le prochain patient du ${doctorOf(place)}.`;
  return `Vous êtes ${ordinal(place.position)} chez le ${doctorOf(place)}, environ ${place.estimate.minutes} minutes d’attente estimée.`;
}

export function WaitingRoom() {
  const rooms = useApi<WaitingRooms>("/patients/me/waiting-room");
  const { reload } = rooms;
  const personHref = usePersonHref();

  // Places change as patients go in: look again every 30 seconds.
  useEffect(() => {
    const every = setInterval(reload, 30_000);
    return () => clearInterval(every);
  }, [reload]);

  if (rooms.failed && !rooms.data) return <LoadProblem onRetry={reload} />;
  if (!rooms.data) {
    return (
      <p role="status" className="mt-6">
        Chargement…
      </p>
    );
  }
  const { items } = rooms.data;
  return (
    <>
      <p role="status" className="sr-only">
        {items.map(summary).join(" ")}
      </p>
      {rooms.failed && (
        <p className={`mt-6 ${waitNotice}`}>
          La mise à jour ne répond pas : ces informations datent peut-être un
          peu.{" "}
          <button
            type="button"
            onClick={reload}
            className="font-semibold underline underline-offset-4"
          >
            Réessayer
          </button>
        </p>
      )}
      {items.length === 0 ? (
        <section className={`${card} mt-6 flex flex-wrap items-start gap-5`}>
          <span className="grid size-20 place-items-center rounded-3xl bg-[#E8F1EA] text-[#0B6E4F]">
            <Icon name="clock" className="size-10" />
          </span>
          <div className="min-w-0 flex-1 basis-64">
            <h2 className={cardTitle}>Vous n’êtes dans aucune salle d’attente</h2>
            <p className="mt-3">
              À votre arrivée au cabinet, le secrétariat vous enregistre. Votre
              place s’affiche alors ici.
            </p>
            <p className="mt-3">
              <Link href={personHref("/patient/appointments")} className={link}>
                Voir les rendez-vous
              </Link>
            </p>
          </div>
        </section>
      ) : (
        <ul className="mt-6 grid gap-6">
          {items.map((place) => (
            <li key={place.appointmentId}>
              <Place place={place} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function Place({ place }: { place: WaitingRoomPlace }) {
  const heading = (
    <>
      <h2 className={cardTitle}>{doctorOf(place)}</h2>
      <p className="mt-1">
        Rendez-vous de {time(place.startsAt)}
        {place.checkedInAt && `, arrivé à ${time(place.checkedInAt)}`}
      </p>
    </>
  );
  if (place.yourTurn) {
    return (
      <section className={`rounded-3xl p-6 sm:p-10 ${warm}`}>
        {heading}
        <p className={`mt-6 ${title} text-4xl leading-none sm:text-7xl`}>
          C’est votre tour
        </p>
        <p className="mt-4 text-xl">Le médecin vous attend.</p>
      </section>
    );
  }
  const { ahead, position, waitingTotal, estimate } = place;
  return (
    <section className={card}>
      {heading}
      <div className="mt-6 grid gap-x-10 gap-y-6 sm:grid-cols-[auto_1fr] sm:items-center">
        <p>
          <span
            className={`${title} block text-8xl leading-none text-[#08513A] sm:text-9xl`}
          >
            {ordinal(position)}
          </span>{" "}
          <span className="mt-1 block text-lg">
            {waitingTotal === 1
              ? "Vous êtes seul à attendre"
              : `sur ${waitingTotal} patients qui attendent`}
          </span>
        </p>
        <div className={`rounded-2xl p-5 ${ahead === 0 ? warm : "bg-[#E8F1EA]"}`}>
          <p className="font-semibold">
            {ahead === 0
              ? "Vous êtes le prochain : restez près de la salle d’attente."
              : "Attente estimée"}
          </p>
          <p className={`mt-1 ${title} text-3xl leading-tight`}>
            {estimate.minutes === 0
              ? "Dès que le médecin est libre"
              : `${ahead === 0 ? "Attente estimée : environ" : "Environ"} ${estimate.minutes} minutes`}
          </p>
        </div>
      </div>

      <QueueLine
        ahead={ahead}
        behind={waitingTotal - position}
        running={place.consultationRunning}
      />

      <p className="mt-5">
        {ahead === 0
          ? "Personne avant vous."
          : ahead === 1
            ? "1 patient avant vous."
            : `${ahead} patients avant vous.`}{" "}
        {place.consultationRunning
          ? "Une consultation est en cours."
          : "Aucune consultation en ce moment."}
      </p>
      <p className={`mt-3 text-sm ${muted}`}>
        L’attente est une estimation, calculée avec{" "}
        {estimate.basis === "today"
          ? `la durée moyenne des consultations d’aujourd’hui (${estimate.perConsultation} min)`
          : `la durée prévue des rendez-vous (${estimate.perConsultation} min)`}
        . Le médecin peut recevoir les patients dans un autre ordre, par exemple
        pour une urgence. La page se met à jour toute seule.
      </p>
    </section>
  );
}
