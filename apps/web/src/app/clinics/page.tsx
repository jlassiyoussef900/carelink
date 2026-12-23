import type { Metadata } from "next";
import { muted, pageTitle } from "@/lib/doctor-theme";
import { ClinicList } from "./clinic-list";

export const metadata: Metadata = {
  title: "Cliniques et hôpitaux | CareLink",
};

export default function ClinicsPage() {
  return (
    <>
      <h1 className={pageTitle}>Cliniques et hôpitaux</h1>
      <p className={`mt-2 ${muted}`}>
        Trouvez un établissement, ses services et ses médecins, puis demandez un
        rendez-vous au médecin de votre choix.
      </p>
      <ClinicList />
    </>
  );
}
