import type { Metadata } from "next";
import { RecordView } from "@/components/medical-record/record-view";
import { ForPerson } from "@/components/for-person";
import { RequireAuth } from "@/components/require-auth";
import { muted, narrowContainer, page, pageTitle } from "@/lib/doctor-theme";
import { SharesPanel } from "./shares-panel";

export const metadata: Metadata = { title: "Mon dossier médical | CareLink" };

export default function PatientRecordPage() {
  return (
    <RequireAuth roles={["patient"]}>
      <main lang="fr" className={page}>
        <div className={narrowContainer}>
          <h1 className={pageTitle}>Mon dossier médical</h1>
          <p className={`mt-3 text-lg ${muted}`}>
            Vos maladies, allergies, vaccins et comptes rendus de consultation,
            au même endroit. Vous seul décidez quels médecins le voient.
          </p>
          <ForPerson area="record">
            <RecordView path="/patients/me/record" viewer="patient" />
            <SharesPanel />
          </ForPerson>
        </div>
      </main>
    </RequireAuth>
  );
}
