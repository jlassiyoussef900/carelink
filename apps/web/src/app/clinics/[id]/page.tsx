import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Photo } from "@/components/photo";
import { api, ApiError } from "@/lib/api";
import { card, cardTitle, link, muted, title } from "@/lib/doctor-theme";
import type { ClinicDetail, ClinicDoctor } from "@/lib/types";
import { kindText } from "../labels";

export const metadata: Metadata = { title: "Clinique | CareLink" };

async function getClinic(id: string) {
  try {
    return await api<ClinicDetail>(`/clinics/${encodeURIComponent(id)}`);
  } catch (error) {
    // 400 is an id that isn't even in the right format.
    if (error instanceof ApiError && [400, 404].includes(error.status)) {
      notFound();
    }
    throw error;
  }
}

export default async function ClinicPage(props: PageProps<"/clinics/[id]">) {
  const { id } = await props.params;
  const clinic = await getClinic(id);
  const others = clinic.doctors.filter((one) => one.departmentId === null);

  return (
    <>
      <Link
        href="/clinics"
        className={`${link} inline-flex min-h-11 items-center`}
      >
        Chercher une autre clinique
      </Link>
      <div className="mt-3 grid items-start gap-6 lg:grid-cols-5">
        <article className={`${card} lg:col-span-2`}>
          <p className="font-semibold text-[#0B5750]">
            {kindText[clinic.kind]}
          </p>
          <h1 className={`${title} text-3xl leading-tight`}>{clinic.name}</h1>
          <p className={`mt-1 text-lg ${muted}`}>
            {clinic.address}, {clinic.city.name} ({clinic.city.governorate})
          </p>
          {clinic.phone && (
            <p className="mt-3 text-lg">
              <a
                href={`tel:${clinic.phone.replace(/\s/g, "")}`}
                className={`${link} inline-flex min-h-11 items-center`}
              >
                Appeler le {clinic.phone}
              </a>
            </p>
          )}
          {clinic.presentation && (
            <p className="mt-4 whitespace-pre-line">{clinic.presentation}</p>
          )}
        </article>

        <section aria-labelledby="departments" className="lg:col-span-3">
          <h2 id="departments" className={cardTitle}>
            Services et médecins
          </h2>
          {clinic.departments.length === 0 && others.length === 0 && (
            <p className={`mt-3 ${muted}`}>
              Cet établissement n’a pas encore ajouté ses services.
            </p>
          )}
          <div className="mt-3 grid gap-4">
            {clinic.departments.map((department) => (
              <section
                key={department.id}
                aria-labelledby={`department-${department.id}`}
                className={card}
              >
                <h3
                  id={`department-${department.id}`}
                  className={`${title} text-xl`}
                >
                  {department.name}
                </h3>
                {department.services && (
                  <p className={`mt-1 whitespace-pre-line ${muted}`}>
                    {department.services}
                  </p>
                )}
                <Doctors
                  doctors={clinic.doctors.filter(
                    (one) => one.departmentId === department.id,
                  )}
                />
              </section>
            ))}
            {others.length > 0 && (
              <section aria-labelledby="others" className={card}>
                <h3 id="others" className={`${title} text-xl`}>
                  Autres médecins
                </h3>
                <Doctors doctors={others} />
              </section>
            )}
          </div>
        </section>
      </div>
    </>
  );
}

function Doctors({ doctors }: { doctors: ClinicDoctor[] }) {
  if (doctors.length === 0) {
    return (
      <p className={`mt-3 ${muted}`}>
        Aucun médecin de ce service n’est sur CareLink pour l’instant.
      </p>
    );
  }
  return (
    <ul className="mt-3 divide-y divide-[#DCEBE8]">
      {doctors.map((doctor) => (
        <li key={doctor.id} className="flex items-center gap-3 py-3">
          <Photo
            person={doctor}
            path={`/doctors/${doctor.id}/photo`}
            className="size-12 rounded-2xl"
          />
          <div className="min-w-0">
            <Link
              href={`/doctors/${doctor.id}`}
              className={`${link} inline-flex min-h-11 items-center`}
            >
              Dr {doctor.firstName} {doctor.lastName}
            </Link>
            <p className={`text-sm ${muted}`}>{doctor.specialty.name}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
