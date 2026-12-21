import type { Metadata } from "next";
import { RequireAuth } from "@/components/require-auth";
import { container, muted, page, pageTitle } from "@/lib/doctor-theme";
import { CabinetWeek } from "./cabinet-week";

export const metadata: Metadata = {
  title: "Calendrier du cabinet | CareLink",
};

export default function SecretaryCalendarPage() {
  return (
    <RequireAuth roles={["secretary"]}>
      <main lang="fr" className={page}>
        <div className={container}>
          <h1 className={pageTitle}>Calendrier du cabinet</h1>
          <p className={`mt-3 text-lg ${muted}`}>
            La semaine de chaque médecin pour qui vous travaillez : horaires,
            congés et rendez-vous. Pour confirmer, accueillir ou déplacer un
            patient, passez par l’accueil du cabinet.
          </p>
          <CabinetWeek />
        </div>
      </main>
    </RequireAuth>
  );
}
