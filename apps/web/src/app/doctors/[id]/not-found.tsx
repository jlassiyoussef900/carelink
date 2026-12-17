import { cardTitle, muted } from "@/lib/doctor-theme";

export default function NotFound() {
  return (
    <>
      <h1 className={cardTitle}>Médecin introuvable</h1>
      <p className={`mt-2 ${muted}`}>
        Ce profil n’existe pas ou n’est pas encore vérifié.
      </p>
    </>
  );
}
