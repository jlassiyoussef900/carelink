import type { Metadata } from "next";
import Link from "next/link";
import { RequireAuth } from "@/components/require-auth";
import { container, link, muted, page, pageTitle } from "@/lib/doctor-theme";
import { PharmacyAccounts } from "./pharmacy-accounts";

export const metadata: Metadata = {
  title: "Pharmacies | Administration | CareLink",
};

export default function AdminPharmaciesPage() {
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
          <h1 className={pageTitle}>Pharmacies</h1>
          <p className={`mt-2 ${muted}`}>
            Personne ne peut s’inscrire comme pharmacien : vous créez la
            pharmacie et le compte de son pharmacien. Chaque création est
            enregistrée dans le journal d’audit.
          </p>
          <PharmacyAccounts />
        </div>
      </main>
    </RequireAuth>
  );
}
