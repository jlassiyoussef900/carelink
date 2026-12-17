import type { Metadata } from "next";
import { RequireAuth } from "@/components/require-auth";
import { muted, narrowContainer, page, pageTitle } from "@/lib/doctor-theme";
import { SecretariesEditor } from "./secretaries-editor";

export const metadata: Metadata = { title: "Mes secrétaires | CareLink" };

export default function SecretariesPage() {
  return (
    <RequireAuth roles={["doctor"]}>
      <main lang="fr" className={page}>
        <div className={narrowContainer}>
          <h1 className={pageTitle}>Mes secrétaires</h1>
          <p className={`mt-3 text-lg ${muted}`}>
            Les personnes de cette liste voient vos rendez-vous. Elles répondent
            aux demandes et notent l’arrivée des patients.
          </p>
          <SecretariesEditor />
        </div>
      </main>
    </RequireAuth>
  );
}
