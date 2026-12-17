import type { Metadata } from "next";
import { RequireAuth } from "@/components/require-auth";
import { AppointmentsBoard } from "@/components/appointments-board";
import { Greeting } from "@/components/greeting";
import { container, page } from "@/lib/doctor-theme";

export const metadata: Metadata = { title: "Mes rendez-vous | CareLink" };

export default function DoctorDashboardPage() {
  return (
    <RequireAuth roles={["doctor"]}>
      <main lang="fr" className={page}>
        <div className={container}>
          <Greeting title="Dr" />
          <AppointmentsBoard
            path="/doctors/me/dashboard"
            dayTitle="Votre journée"
          />
        </div>
      </main>
    </RequireAuth>
  );
}
