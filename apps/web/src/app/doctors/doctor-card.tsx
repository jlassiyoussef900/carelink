import Link from "next/link";
import { Icon } from "@/components/icons";
import { Photo } from "@/components/photo";
import { consultationText, languageText } from "@/lib/doctor-labels";
import { card, muted, title } from "@/lib/doctor-theme";
import type { DoctorSearchResult } from "@/lib/types";
import { SpecialtyMark } from "@/components/marks";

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
      className={`${card} group relative flex flex-wrap items-center gap-x-6 gap-y-4 transition-[border-color,transform] duration-300 hover:border-[#0B6E4F] motion-safe:hover:-translate-y-0.5`}
    >
      <div className="flex min-w-0 flex-1 basis-72 gap-4">
        <Photo
          person={doctor}
          path={`/doctors/${doctor.id}/photo`}
          className="size-20 rounded-full text-3xl"
        />
        <div className="min-w-0">
          <h2 className={`${title} text-3xl leading-tight`}>
            {/* The link covers the card, but is read as the name only. */}
            <Link
              href={`/doctors/${doctor.id}`}
              className="after:absolute after:inset-0 after:rounded-[20px] group-hover:text-[#08513A]"
            >
              Dr {doctor.firstName} {doctor.lastName}
            </Link>
          </h2>
          <p className="mt-1 inline-flex items-center gap-1.5 font-medium text-[#08513A]">
            <SpecialtyMark name={doctor.specialty.name} />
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
          <p className="mt-2 flex items-center gap-1 text-sm font-medium text-[#08513A]">
            <Icon name="check" className="size-4" />
            Vérifié par CareLink
          </p>
        </div>
      </div>
      {slot ? (
        <p className="relative w-full overflow-hidden rounded-2xl bg-[#0A3B2C] px-5 py-4 text-white sm:w-56">
          <span className="block text-sm text-[#C9E3D3]">Prochain créneau</span>{" "}
          <time dateTime={slot.toISOString()}>
            <span
              className={`${title} block text-4xl leading-tight tabular-nums`}
            >
              {timeFormat.format(slot)}
            </span>{" "}
            <span className="block text-[#C9E3D3] first-letter:uppercase">
              {dayFormat.format(slot)}
            </span>
          </time>
        </p>
      ) : (
        <p
          className={`w-full rounded-2xl border border-dashed border-[#7D8A84] px-4 py-3 text-sm sm:w-52 ${muted}`}
        >
          Aucun créneau dans les 14 jours
        </p>
      )}
    </li>
  );
}
