import type { Metadata } from "next";
import { Greeting } from "@/components/greeting";
import { RequireAuth } from "@/components/require-auth";
import { container, page } from "@/lib/doctor-theme";
import { LabDesk } from "./lab-desk";

export const metadata: Metadata = { title: "Mon laboratoire | CareLink" };

export default function LabPage() {
  return (
    <RequireAuth roles={["lab"]}>
      <main lang="fr" className={page}>
        <div className={container}>
          <Greeting />
          <LabDesk />
        </div>
      </main>
    </RequireAuth>
  );
}
