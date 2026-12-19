import type { Metadata } from "next";
import { RequireAuth } from "@/components/require-auth";
import { container, muted, page, pageTitle } from "@/lib/doctor-theme";
import { TimeOffManager } from "./time-off";
import { WeekCalendar } from "./week-calendar";

export const metadata: Metadata = { title: "Calendrier | CareLink" };

export default function DoctorCalendarPage() {
  return (
    <RequireAuth roles={["doctor"]}>
      <main lang="fr" className={page}>
        <div className={container}>
          <h1 className={pageTitle}>Calendrier</h1>
          <p className={`mt-3 text-lg ${muted}`}>
            Votre semaine : horaires, rendez-vous et congés. Les jours de congé,
            les patients ne peuvent plus réserver.
          </p>
          <WeekCalendar />
          <TimeOffManager />
        </div>
      </main>
    </RequireAuth>
  );
}
