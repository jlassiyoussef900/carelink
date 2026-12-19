import type { Metadata } from "next";
import { RequireAuth } from "@/components/require-auth";
import { muted, narrowContainer, page, pageTitle } from "@/lib/doctor-theme";
import { SharedPatients } from "./shared-patients";

export const metadata: Metadata = { title: "Dossiers partagés | CareLink" };

export default function DoctorPatientsPage() {
  return (
    <RequireAuth roles={["doctor"]}>
      <main lang="fr" className={page}>
        <div className={narrowContainer}>
          <h1 className={pageTitle}>Dossiers partagés</h1>
          <p className={`mt-3 text-lg ${muted}`}>
            Les patients qui ont partagé leur dossier médical avec vous. Chaque
            consultation du dossier est enregistrée.
          </p>
          <SharedPatients />
        </div>
      </main>
    </RequireAuth>
  );
}
