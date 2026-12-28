import type { Metadata } from "next";
import Link from "next/link";
import { RequireAuth } from "@/components/require-auth";
import { container, link, muted, page, pageTitle } from "@/lib/doctor-theme";
import { DoctorVerification } from "./doctor-verification";
import { NewSecretary } from "./new-secretary";
import { ReferenceData } from "./reference-data";
import { UserManagement } from "./user-management";

export const metadata: Metadata = { title: "Administration | CareLink" };

export default function AdminPage() {
  return (
    <RequireAuth roles={["admin"]}>
      <main lang="fr" className={page}>
        <div className={container}>
          <h1 className={pageTitle}>Administration</h1>
          <p className={`mt-2 ${muted}`}>
            Chaque action est enregistrée dans le journal d’audit.
          </p>
          <p className="mt-2">
            <Link href="/admin/insights" className={link}>
              Statistiques et historique des actions
            </Link>
          </p>
          <p className="mt-2">
            <Link href="/admin/pharmacies" className={link}>
              Pharmacies et comptes pharmaciens
            </Link>
          </p>
          <p className="mt-2">
            <Link href="/admin/labs" className={link}>
              Laboratoires et leurs comptes
            </Link>
          </p>
          <p className="mt-2">
            <Link href="/admin/clinics" className={link}>
              Cliniques, hôpitaux et leurs comptes
            </Link>
          </p>
          <div className="mt-8 grid gap-6">
            <DoctorVerification />
            <UserManagement />
            <div className="grid gap-6 lg:grid-cols-2">
              <NewSecretary />
              <ReferenceData />
            </div>
          </div>
        </div>
      </main>
    </RequireAuth>
  );
}
