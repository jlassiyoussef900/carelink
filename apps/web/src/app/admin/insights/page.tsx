import type { Metadata } from "next";
import Link from "next/link";
import { RequireAuth } from "@/components/require-auth";
import { container, link, muted, page, pageTitle } from "@/lib/doctor-theme";
import { History } from "./history";
import { Numbers } from "./numbers";

export const metadata: Metadata = {
  title: "Statistiques | Administration | CareLink",
};

export default function AdminInsightsPage() {
  return (
    <RequireAuth roles={["admin"]}>
      <main className={page}>
        <div className={container}>
          <Link
            href="/admin"
            className={`${link} inline-flex min-h-11 items-center`}
          >
            Retour à l’administration
          </Link>
          <h1 className={pageTitle}>Statistiques</h1>
          <p className={`mt-2 ${muted}`}>
            Des totaux et l’historique des actions sensibles. Aucun patient n’y
            est nommé.
          </p>
          <div className="mt-8 grid gap-6">
            <Numbers />
            <History />
          </div>
        </div>
      </main>
    </RequireAuth>
  );
}
