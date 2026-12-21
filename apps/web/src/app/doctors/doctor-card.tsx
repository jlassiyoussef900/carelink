import Link from "next/link";
import { Icon } from "@/components/icons";
import { Photo } from "@/components/photo";
import { consultationText, languageText } from "@/lib/doctor-labels";
import { card, muted, title } from "@/lib/doctor-theme";
import type { DoctorSearchResult } from "@/lib/types";

const timeZone = "Africa/Tunis";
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

export function DoctorCard({
  doctor,
}: {
  doctor: DoctorSearchResult["items"][number];
}) {
  const { city, clinicAddress, languages, consultationTypes } = doctor;
  const slot = doctor.nextSlot ? new Date(doctor.nextSlot) : null;
  return (
    <li
      className={`${card} relative flex flex-wrap items-center gap-x-6 gap-y-4 hover:border-[#0F766E] motion-safe:transition-colors`}
    >
      <div className="flex min-w-0 flex-1 basis-72 gap-4">
        <Photo
          person={doctor}
          path={`/doctors/${doctor.id}/photo`}
          className="size-16 rounded-2xl text-2xl"
        />
        <div className="min-w-0">
          <h2 className={`${title} text-xl leading-tight`}>
            {/* The link covers the card, but is read as the name only. */}
            <Link
              href={`/doctors/${doctor.id}`}
              className="after:absolute after:inset-0 after:rounded-3xl"
            >
              Dr {doctor.firstName} {doctor.lastName}
            </Link>
          </h2>
          <p className="font-semibold text-[#0B5750]">
            {doctor.specialty.name}
          </p>
          <p className={`mt-1 ${muted}`}>
            {city.name}
            {clinicAddress && `, ${clinicAddress}`}
          </p>
          <p className={`mt-1 text-sm ${muted}`}>
            {[
              ...consultationTypes.map((type) => consultationText[type]),
              ...languages.map((language) => languageText[language]),
            ].join(" · ")}
          </p>
          <p className="mt-2 flex items-center gap-1 text-sm font-semibold text-[#0B5750]">
            <Icon name="check" className="size-4" />
            Vérifié par CareLink
          </p>
        </div>
      </div>
      {slot ? (
        <p className="w-full rounded-2xl bg-[#E6F5F1] px-4 py-3 sm:w-52">
          <span className={`block text-sm ${muted}`}>Prochain créneau</span>{" "}
          <time dateTime={slot.toISOString()}>
            <span className={`${title} block text-2xl tabular-nums`}>
              {timeFormat.format(slot)}
            </span>{" "}
            <span className="block first-letter:uppercase">
              {dayFormat.format(slot)}
            </span>
          </time>
        </p>
      ) : (
        <p
          className={`w-full rounded-2xl border border-dashed border-[#6F918B] px-4 py-3 text-sm sm:w-52 ${muted}`}
        >
          Aucun créneau dans les 14 jours
        </p>
      )}
    </li>
  );
}
