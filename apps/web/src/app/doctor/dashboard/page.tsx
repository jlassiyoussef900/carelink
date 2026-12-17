import type { Metadata } from "next";
import { RequireAuth } from "@/components/require-auth";
import { container, page } from "@/lib/doctor-theme";
import { Dashboard } from "./dashboard";

export const metadata: Metadata = { title: "Mes rendez-vous | CareLink" };

export default function DoctorDashboardPage() {
  return (
    <RequireAuth roles={["doctor"]}>
      <main lang="fr" className={page}>
        <div className={container}>
          <Dashboard />
        </div>
      </main>
    </RequireAuth>
  );
}
