import type { Metadata } from "next";
import Link from "next/link";
import { RequireAuth } from "@/components/require-auth";
import { container, link, muted, page, pageTitle } from "@/lib/doctor-theme";
import { LabAccounts } from "./lab-accounts";

export const metadata: Metadata = {
  title: "Laboratoires | Administration | CareLink",
};

export default function AdminLabsPage() {
  return (
    <RequireAuth roles={["admin"]}>
      <main lang="fr" className={page}>
        <div className={container}>
          <Link
            href="/admin"
            className={`${link} inline-flex min-h-11 items-center`}
          >
            Retour à l’administration
          </Link>
          <h1 className={pageTitle}>Laboratoires</h1>
          <p className={`mt-2 ${muted}`}>
            Personne ne peut s’inscrire comme laboratoire : vous créez le
            laboratoire et le compte de la personne qui envoie les résultats.
            Chaque création est enregistrée dans le journal d’audit.
          </p>
          <LabAccounts />
        </div>
      </main>
    </RequireAuth>
  );
}
