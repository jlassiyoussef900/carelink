import Link from "next/link";
import type { Doctor } from "@/lib/types";

export function DoctorCard({ doctor }: { doctor: Doctor }) {
  return (
    <li>
      <Link
        href={`/doctors/${doctor.id}`}
        className="block rounded-xl border border-slate-200 p-4 hover:border-teal-700 hover:bg-teal-50/40 focus-visible:outline-2 focus-visible:outline-teal-700"
      >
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
      </Link>
    </li>
  );
}
