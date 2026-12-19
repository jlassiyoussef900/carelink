import type { Metadata } from "next";
import Link from "next/link";
import { link, narrowContainer, page, pageTitle } from "@/lib/doctor-theme";

export const metadata: Metadata = { title: "Compte supprimé | CareLink" };

export default function AccountDeletedPage() {
  return (
    <main lang="fr" className={page}>
      <div className={narrowContainer}>
        <h1 className={pageTitle}>Votre compte est supprimé</h1>
        <p className="mt-4 text-lg">
          Vos rendez-vous à venir sont annulés et vos accès sont fermés. Merci
          d’avoir utilisé CareLink.
        </p>
        <p className="mt-4">
          <Link href="/" className={link}>
            Revenir à l’accueil
          </Link>
        </p>
      </div>
    </main>
  );
}
