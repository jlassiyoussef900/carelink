import type { Metadata } from "next";
import { RequireAuth } from "@/components/require-auth";
import { muted, narrowContainer, page, pageTitle } from "@/lib/doctor-theme";
import { SharedDocuments } from "./shared-documents";

export const metadata: Metadata = { title: "Documents partagés | CareLink" };

export default function DoctorDocumentsPage() {
  return (
    <RequireAuth roles={["doctor"]}>
      <main lang="fr" className={page}>
        <div className={narrowContainer}>
          <h1 className={pageTitle}>Documents partagés</h1>
          <p className={`mt-3 text-lg ${muted}`}>
            Les documents que vos patients ont choisi de vous montrer. Un
            patient peut retirer le partage à tout moment ; chaque ouverture est
            enregistrée.
          </p>
          <SharedDocuments />
        </div>
      </main>
    </RequireAuth>
  );
}
