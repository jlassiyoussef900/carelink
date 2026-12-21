import type { Metadata } from "next";
import { container, muted, page, pageTitle } from "@/lib/doctor-theme";
import { LabList } from "./lab-list";
import { LabArt } from "@/components/illustrations";
import { PageIntro } from "@/components/page-intro";

export const metadata: Metadata = { title: "Laboratoires | CareLink" };

export default function LabsPage() {
  return (
    <main lang="fr" className={page}>
      <div className={container}>
        <PageIntro art={<LabArt />}>
          <h1 className={pageTitle}>Laboratoires d’analyses</h1>
          <p className={`mt-2 ${muted}`}>
            Trouvez un laboratoire et ses analyses. Pour recevoir vos résultats
            dans « Mes documents », autorisez le laboratoire sur votre page «
            Mes documents ».
          </p>
        </PageIntro>
        <LabList />
        <p className={`mt-8 text-sm ${muted}`}>
          Projet universitaire. Les laboratoires, leurs analyses et leurs prix
          sont fictifs.
        </p>
      </div>
    </main>
  );
}
