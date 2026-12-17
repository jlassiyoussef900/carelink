import type { Metadata } from "next";
import { RequireAuth } from "@/components/require-auth";
import { ScheduleEditor } from "./schedule-editor";

export const metadata: Metadata = { title: "Mes horaires | CareLink" };

export default function AvailabilityPage() {
  return (
    <RequireAuth roles={["doctor"]}>
      <main lang="fr" className="flex-1 bg-white text-slate-900">
        <div className="mx-auto max-w-2xl px-5 py-12">
          <h1 className="text-3xl font-semibold tracking-tight">
            Mes horaires
          </h1>
          <p className="mt-3 text-slate-700">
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
