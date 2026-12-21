"use client";

import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import { cardTitle, muted, secondaryButton } from "@/lib/doctor-theme";

/** Only for visitors: someone who is logged in already has an account. */
export function ForDoctors() {
  const { user, loading } = useAuth();
  if (loading || user) return null;
  return (
    <section aria-labelledby="medecins" className="border-t border-[#E3E1D9] bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6 px-4 py-10 sm:px-5">
        <div className="max-w-2xl">
          <h2 id="medecins" className={cardTitle}>
            Vous êtes médecin ?
          </h2>
          <p className={`mt-2 ${muted}`}>
            Gérez vos demandes, votre calendrier et votre salle d’attente. Votre
            profil est vérifié avant d’apparaître dans la recherche.
          </p>
        </div>
        <Link href="/register" className={secondaryButton}>
          Créer un compte médecin
        </Link>
      </div>
    </section>
  );
}
