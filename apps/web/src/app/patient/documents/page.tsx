import type { Metadata } from "next";
import { RequireAuth } from "@/components/require-auth";
import { muted, narrowContainer, page, pageTitle } from "@/lib/doctor-theme";
import { LabAccess } from "./lab-access";
import { MyDocuments } from "./my-documents";

export const metadata: Metadata = { title: "Mes documents | CareLink" };

export default function PatientDocumentsPage() {
  return (
    <RequireAuth roles={["patient"]}>
      <main lang="fr" className={page}>
        <div className={narrowContainer}>
          <h1 className={pageTitle}>Mes documents</h1>
          <p className={`mt-2 ${muted}`}>
            Vos ordonnances, analyses et comptes rendus, en PDF ou en photo.
            Seuls vous et les médecins avec qui vous partagez un document le
            voient. Données fictives uniquement.
          </p>
          <MyDocuments />
          <LabAccess />
        </div>
      </main>
    </RequireAuth>
  );
}
