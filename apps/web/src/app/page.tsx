import Link from "next/link";
import {
  container,
  muted,
  page,
  primaryButton,
  secondaryButton,
  title,
} from "@/lib/doctor-theme";

export default function Home() {
  return (
    <main className={`${page} flex items-center`}>
      <div className={`w-full ${container}`}>
        <h1
          className={`max-w-3xl ${title} text-4xl leading-tight sm:text-5xl`}
        >
          Trouvez un médecin vérifié et prenez rendez-vous.
        </h1>
        <p className={`mt-5 max-w-2xl text-lg ${muted}`}>
          CareLink réunit les patients et les médecins en Tunisie, simplement et
          en sécurité.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/doctors" className={primaryButton}>
            Trouver un médecin
          </Link>
          <Link href="/register" className={secondaryButton}>
            Créer un compte
          </Link>
          <Link href="/login" className={secondaryButton}>
            Se connecter
          </Link>
        </div>
      </div>
    </main>
  );
}
