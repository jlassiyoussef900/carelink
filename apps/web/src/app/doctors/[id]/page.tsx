import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Photo } from "@/components/photo";
import { api, ApiError } from "@/lib/api";
import { consultationText, languageText } from "@/lib/doctor-labels";
import { card, link, muted, title } from "@/lib/doctor-theme";
import type { DoctorPage as DoctorDetail } from "@/lib/types";
import { FreeSlots } from "./free-slots";

export const metadata: Metadata = { title: "Profil du médecin | CareLink" };

async function getDoctor(id: string): Promise<DoctorDetail> {
  try {
    return await api<DoctorDetail>(`/doctors/${encodeURIComponent(id)}`);
  } catch (error) {
    // 400 is an id that isn't even in the right format.
    if (error instanceof ApiError && [400, 404].includes(error.status)) {
      notFound();
    }
    throw error;
  }
}

export default async function DoctorPage(props: PageProps<"/doctors/[id]">) {
  const { id } = await props.params;
  const doctor = await getDoctor(id);

  return (
    <div className="grid items-start gap-6 lg:grid-cols-3">
      <article className={card}>
        <Photo
          person={doctor}
          path={`/doctors/${doctor.id}/photo`}
          className="size-22 rounded-[28px] text-3xl"
        />
        <h1 className={`${title} mt-5 text-3xl leading-tight`}>
          Dr {doctor.firstName} {doctor.lastName}
        </h1>
        <p className="mt-1 text-lg font-semibold text-[#0B5750]">
          {doctor.specialty.name}
        </p>
        <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#D8EFEA] py-1.5 pr-3.5 pl-2.5 text-sm font-semibold text-[#0B5750]">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="size-5 shrink-0"
          >
            <circle cx="12" cy="12" r="9" />
            <path d="M8 12.5l2.7 2.5L16 9.5" />
          </svg>
          Vérifié par CareLink
        </p>

        <h2 className="mt-7 text-lg font-bold">Présentation</h2>
        <p className={`mt-1.5 whitespace-pre-line ${muted}`}>
          {doctor.bio ?? "Ce médecin n’a pas encore ajouté de présentation."}
        </p>

        <h2 className="mt-6 text-lg font-bold">Cabinet</h2>
        <address className={`mt-1.5 not-italic ${muted}`}>
          {doctor.clinicAddress && <div>{doctor.clinicAddress}</div>}
          <div>
            {doctor.city.name}, gouvernorat de {doctor.city.governorate}
          </div>
        </address>
        {doctor.clinic && (
          <p className={`mt-3 ${muted}`}>
            Exerce à{" "}
            <Link href={`/clinics/${doctor.clinic.id}`} className={link}>
              {doctor.clinic.name}
            </Link>
          </p>
        )}

        <h2 className="mt-6 text-lg font-bold">Consultations</h2>
        <p className={`mt-1.5 ${muted}`}>
          {doctor.consultationTypes.map((t) => consultationText[t]).join(", ")}
        </p>
        {doctor.consultationTypes.includes("home") && (
          <p className={`mt-1.5 text-sm ${muted}`}>
            Pour une visite à domicile, demandez un rendez-vous, puis organisez
            la visite avec le cabinet.
          </p>
        )}

        {doctor.languages.length > 0 && (
          <>
            <h2 className="mt-6 text-lg font-bold">Langues parlées</h2>
            <p className={`mt-1.5 ${muted}`}>
              {doctor.languages.map((l) => languageText[l]).join(", ")}
            </p>
          </>
        )}
      </article>

      <FreeSlots
        doctorId={doctor.id}
        doctorName={`${doctor.firstName} ${doctor.lastName}`}
      />
    </div>
  );
}
