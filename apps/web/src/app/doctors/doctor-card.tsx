import Link from "next/link";
import { Photo } from "@/components/photo";
import type { DoctorSearchResult } from "@/lib/types";

const slotFormat = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "Africa/Tunis",
  weekday: "long",
  day: "numeric",
  month: "long",
  hour: "2-digit",
  minute: "2-digit",
});

export function DoctorCard({
  doctor,
}: {
  doctor: DoctorSearchResult["items"][number];
}) {
  return (
    <li>
      <Link
        href={`/doctors/${doctor.id}`}
        className="flex gap-4 rounded-xl border border-slate-200 p-4 hover:border-teal-700 hover:bg-teal-50/40 focus-visible:outline-2 focus-visible:outline-teal-700"
      >
        <Photo
          person={doctor}
          path={`/doctors/${doctor.id}/photo`}
          className="size-14 rounded-2xl text-xl"
        />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-teal-700">
            {doctor.specialty.name}
          </p>
          <div className="mt-1 flex items-start justify-between gap-3">
            <h2 className="text-lg font-semibold">
              Dr {doctor.firstName} {doctor.lastName}
            </h2>
            <span className="shrink-0 rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-medium text-teal-800">
              Vérifié
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-600">
            {doctor.city.name}
            {doctor.clinicAddress && ` · ${doctor.clinicAddress}`}
          </p>
          <p className="mt-2 text-sm">
            {doctor.nextSlot ? (
              <>
                Prochain créneau :{" "}
                <time dateTime={doctor.nextSlot} className="font-semibold">
                  {slotFormat.format(new Date(doctor.nextSlot))}
                </time>
              </>
            ) : (
              "Aucun créneau dans les 14 jours"
            )}
          </p>
        </div>
      </Link>
    </li>
  );
}
