import type { Metadata } from "next";
import { Greeting } from "@/components/greeting";
import { RequireAuth } from "@/components/require-auth";
import { container, page } from "@/lib/doctor-theme";
import { ClinicDesk } from "./clinic-desk";

export const metadata: Metadata = { title: "Ma clinique | CareLink" };

export default function ClinicPage() {
  return (
    <RequireAuth roles={["clinic"]}>
      <main lang="fr" className={page}>
        <div className={container}>
          <Greeting />
          <ClinicDesk />
        </div>
      </main>
    </RequireAuth>
  );
}
