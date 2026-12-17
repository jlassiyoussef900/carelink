import type { Metadata } from "next";
import { RequireAuth } from "@/components/require-auth";
import { muted, narrowContainer, page, pageTitle } from "@/lib/doctor-theme";
import { ScheduleEditor } from "./schedule-editor";

export const metadata: Metadata = { title: "Mes horaires | CareLink" };

export default function AvailabilityPage() {
  return (
    <RequireAuth roles={["doctor"]}>
      <main lang="fr" className={page}>
        <div className={narrowContainer}>
          <h1 className={pageTitle}>Mes horaires</h1>
          <p className={`mt-3 text-lg ${muted}`}>
            Indiquez votre semaine habituelle. Les patients verront les créneaux
            libres pendant ces heures. Les rendez-vous déjà pris ne changent pas.
            Pour finir à minuit, écrivez 00:00 comme heure de fin.
          </p>
          <ScheduleEditor />
        </div>
      </main>
    </RequireAuth>
  );
}
