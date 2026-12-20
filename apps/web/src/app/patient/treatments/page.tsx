import type { Metadata } from "next";
import { ForPerson } from "@/components/for-person";
import { RequireAuth } from "@/components/require-auth";
import { muted, narrowContainer, page, pageTitle } from "@/lib/doctor-theme";
import { PatientTreatments } from "./patient-treatments";
import { StockAlerts } from "./stock-alerts";

export const metadata: Metadata = { title: "Traitements | CareLink" };

export default function PatientTreatmentsPage() {
  return (
    <RequireAuth roles={["patient"]}>
      <main lang="fr" className={page}>
        <div className={narrowContainer}>
          <h1 className={pageTitle}>Traitements</h1>
          <p className={`mt-2 ${muted}`}>
            Recopiez les instructions de votre médecin. CareLink vous les
            rappelle, mais ne choisit ni ne change jamais une dose.
          </p>
          <ForPerson area="treatments">
            <PatientTreatments />
          </ForPerson>
          <StockAlerts />
        </div>
      </main>
    </RequireAuth>
  );
}
