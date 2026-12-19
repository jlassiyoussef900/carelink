import type { Metadata } from "next";
import { ForPerson } from "@/components/for-person";
import { RequireAuth } from "@/components/require-auth";
import { narrowContainer, page, pageTitle } from "@/lib/doctor-theme";
import { PatientAppointments } from "./patient-appointments";

export const metadata: Metadata = { title: "Mes rendez-vous | CareLink" };

export default function PatientAppointmentsPage() {
  return (
    <RequireAuth roles={["patient"]}>
      <main lang="fr" className={page}>
        <div className={narrowContainer}>
          <h1 className={pageTitle}>Mes rendez-vous</h1>
          <ForPerson area="appointments">
            <PatientAppointments />
          </ForPerson>
        </div>
      </main>
    </RequireAuth>
  );
}
