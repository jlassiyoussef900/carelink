import Link from "next/link";
import { title, warm } from "@/lib/doctor-theme";
import type { WaitingRoomPlace } from "@/lib/types";

function placeText(place: WaitingRoomPlace) {
  if (place.yourTurn) return "C’est votre tour";
  if (place.ahead === 0) return "Vous êtes le prochain patient";
  return `${place.ahead} ${place.ahead === 1 ? "patient" : "patients"} avant vous`;
}

function details(place: WaitingRoomPlace) {
  const doctor = `Dr ${place.doctor.firstName} ${place.doctor.lastName}`;
  if (place.yourTurn) return `${doctor} vous attend.`;
  // Always said to be an estimate, as on the waiting room page.
  return place.estimate.minutes === 0
    ? `${doctor}, dès que le médecin est libre.`
    : `${doctor}, attente estimée à environ ${place.estimate.minutes} minutes.`;
}

/** Only on the day, once the patient has arrived at the clinic. */
export function QueuePlaces({ places }: { places: WaitingRoomPlace[] }) {
  return (
    // Always on the page, so that screen readers announce a change.
    <div role="status">
      {places.map((place) => (
        <div
          key={place.appointmentId}
          className={`mt-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-3xl p-5 sm:p-7 ${warm}`}
        >
          <div>
            <p className={`${title} text-3xl leading-tight sm:text-4xl`}>
              {placeText(place)}
            </p>
            <p className="mt-1 text-lg">{details(place)}</p>
          </div>
          <Link
            href="/patient/waiting-room"
            className="font-semibold underline underline-offset-4 hover:no-underline"
          >
            Voir la salle d’attente
          </Link>
        </div>
      ))}
    </div>
  );
}
