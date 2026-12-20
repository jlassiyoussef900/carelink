import type { Metadata } from "next";
import Link from "next/link";
import {
  container,
  muted,
  page,
  pageTitle,
  primaryButton,
  secondaryButton,
} from "@/lib/doctor-theme";

export const metadata: Metadata = { title: "Page introuvable | CareLink" };

export default function NotFound() {
  return (
    <main className={`${page} flex items-center`}>
      <div className={`w-full ${container}`}>
        <h1 className={pageTitle}>Page introuvable</h1>
        <p className={`mt-3 max-w-xl text-lg ${muted}`}>
          Cette adresse n’existe pas, ou la page a changé de place. Vérifiez
          l’adresse, ou repartez d’ici :
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/" className={primaryButton}>
            Aller à l’accueil
          </Link>
          <Link href="/doctors" className={secondaryButton}>
            Trouver un médecin
          </Link>
        </div>
      </div>
    </main>
  );
}
