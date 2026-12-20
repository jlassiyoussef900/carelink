import Link from "next/link";
import { link, muted } from "@/lib/doctor-theme";

export function SiteFooter() {
  return (
    <footer className="border-t border-[#DCEBE8] bg-white">
      <div className={`mx-auto max-w-6xl px-4 py-6 text-sm sm:px-5 ${muted}`}>
        <p>
          <Link href="/urgence" className={`${link} font-semibold`}>
            Urgence : appelez le 190 (SAMU)
          </Link>
        </p>
        <p className="mt-2">
          CareLink est un projet universitaire. Toutes les personnes, pharmacies
          et données sont inventées. Le site ne remplace pas l’avis d’un
          médecin.
        </p>
      </div>
    </footer>
  );
}
