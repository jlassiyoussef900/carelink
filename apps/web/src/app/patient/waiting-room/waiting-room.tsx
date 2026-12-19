"use client";

import Link from "next/link";
import { useEffect } from "react";
import { LoadProblem } from "@/components/load-problem";
import {
  card,
  cardTitle,
  goodNotice,
  link,
  muted,
  title,
  waitNotice,
} from "@/lib/doctor-theme";
import { usePersonHref } from "@/lib/acting-for";
import type { WaitingRoomPlace, WaitingRooms } from "@/lib/types";
import { useApi } from "@/lib/use-api";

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
        <section className={`${card} mt-6`}>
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
  const heading = <h2 className={cardTitle}>{doctorOf(place)}</h2>;
  const booked = (
    <p className={`mt-1 ${muted}`}>
      Rendez-vous de {time(place.startsAt)}
      {place.checkedInAt && `, arrivé à ${time(place.checkedInAt)}`}
    </p>
  );
  if (place.yourTurn) {
    return (
      <section className={card}>
        {heading}
        {booked}
        <p className={`mt-4 text-xl font-semibold ${goodNotice}`}>
          C’est votre tour : le médecin vous attend.
        </p>
      </section>
    );
  }
  const { estimate } = place;
  return (
    <section className={card}>
      {heading}
      {booked}
      <div className="mt-5 flex flex-wrap items-center gap-x-8 gap-y-4">
        <p className="flex items-baseline gap-2">
          <span className={`${title} text-5xl leading-none text-[#0B5750]`}>
            {ordinal(place.position)}
          </span>
          <span className="text-lg">
            {place.ahead === 0
              ? "Vous êtes le prochain"
              : `sur ${place.waitingTotal} patients qui attendent`}
          </span>
        </p>
        <dl className="grid gap-1">
          <div className="flex gap-2">
            <dt className="font-semibold">Avant vous :</dt>
            <dd>
              {place.ahead === 0
                ? "personne"
                : place.ahead === 1
                  ? "1 patient"
                  : `${place.ahead} patients`}
            </dd>
          </div>
          <div className="flex gap-2">
            <dt className="font-semibold">Consultation :</dt>
            <dd>
              {place.consultationRunning ? "en cours" : "aucune en ce moment"}
            </dd>
          </div>
        </dl>
      </div>
      <div className={`mt-5 ${waitNotice}`}>
        <p className="text-lg">
          <span className="font-semibold">Attente estimée :</span>{" "}
          {estimate.minutes === 0
            ? "vous passez dès que le médecin est libre"
            : `environ ${estimate.minutes} minutes`}
        </p>
        <p className="mt-1 text-sm">
          C’est une estimation, calculée avec{" "}
          {estimate.basis === "today"
            ? `la durée moyenne des consultations d’aujourd’hui (${estimate.perConsultation} min)`
            : `la durée prévue des rendez-vous (${estimate.perConsultation} min)`}
          . Le médecin peut recevoir les patients dans un autre ordre, par
          exemple pour une urgence.
        </p>
      </div>
      {place.ahead === 0 && (
        <p className="mt-4 font-semibold">Restez près de la salle d’attente.</p>
      )}
    </section>
  );
}
