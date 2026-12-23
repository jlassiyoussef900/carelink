import type { Metadata } from "next";
import Link from "next/link";
import { RequireAuth } from "@/components/require-auth";
import { container, link, muted, page, pageTitle } from "@/lib/doctor-theme";
import { ClinicAccounts } from "./clinic-accounts";

export const metadata: Metadata = {
  title: "Cliniques | Administration | CareLink",
};

export default function AdminClinicsPage() {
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
          <h1 className={pageTitle}>Cliniques et hôpitaux</h1>
          <p className={`mt-2 ${muted}`}>
            Personne ne peut s’inscrire comme clinique : vous créez
            l’établissement et le compte de la personne qui tient sa page. Les
            médecins, eux, acceptent ou refusent son invitation. Chaque création
            est enregistrée dans le journal d’audit.
          </p>
          <ClinicAccounts />
        </div>
      </main>
    </RequireAuth>
  );
}
