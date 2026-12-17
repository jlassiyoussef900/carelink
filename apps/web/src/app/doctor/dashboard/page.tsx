import type { Metadata } from "next";
import { RequireAuth } from "@/components/require-auth";
import { Dashboard } from "./dashboard";

export const metadata: Metadata = { title: "Mes rendez-vous | CareLink" };

export default function DoctorDashboardPage() {
  return (
    <RequireAuth roles={["doctor"]}>
      <main lang="fr" className="flex-1 bg-white text-slate-900">
        <div className="mx-auto max-w-3xl px-5 py-10">
          <h1 className="text-3xl font-semibold tracking-tight">
            Mes rendez-vous
          </h1>
          <Dashboard />
        </div>
      </main>
    </RequireAuth>
  );
}
