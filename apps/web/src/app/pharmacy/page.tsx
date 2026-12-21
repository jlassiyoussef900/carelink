import type { Metadata } from "next";
import { Greeting } from "@/components/greeting";
import { RequireAuth } from "@/components/require-auth";
import { container, page } from "@/lib/doctor-theme";
import { PharmacyDesk } from "./pharmacy-desk";

export const metadata: Metadata = { title: "Ma pharmacie | CareLink" };

export default function PharmacistPage() {
  return (
    <RequireAuth roles={["pharmacist"]}>
      <main lang="fr" className={page}>
        <div className={container}>
          <Greeting />
          <PharmacyDesk />
        </div>
      </main>
    </RequireAuth>
  );
}
