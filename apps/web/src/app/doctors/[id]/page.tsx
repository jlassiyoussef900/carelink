import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import type { Doctor } from "@/lib/types";
import { FreeSlots } from "./free-slots";

export const metadata: Metadata = { title: "Profil du médecin | CareLink" };

async function getDoctor(id: string): Promise<Doctor> {
  try {
    return await api<Doctor>(`/doctors/${encodeURIComponent(id)}`);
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
    <article>
      <p className="font-medium text-teal-700">{doctor.specialty.name}</p>
      <h1 className="mt-1 text-3xl font-semibold tracking-tight">
        Dr {doctor.firstName} {doctor.lastName}
      </h1>
      <p className="mt-3 inline-block rounded-full bg-teal-50 px-3 py-1 text-sm font-medium text-teal-800">
        Vérifié par CareLink
      </p>

      <h2 className="mt-10 text-lg font-semibold">Présentation</h2>
      <p className="mt-2 whitespace-pre-line text-slate-700">
        {doctor.bio ?? "Ce médecin n’a pas encore ajouté de présentation."}
      </p>

      <h2 className="mt-8 text-lg font-semibold">Cabinet</h2>
      <address className="mt-2 not-italic text-slate-700">
        {doctor.clinicAddress && <div>{doctor.clinicAddress}</div>}
        <div>
          {doctor.city.name}, gouvernorat de {doctor.city.governorate}
        </div>
      </address>

      <FreeSlots
        doctorId={doctor.id}
        doctorName={`${doctor.firstName} ${doctor.lastName}`}
      />
    </article>
  );
}
