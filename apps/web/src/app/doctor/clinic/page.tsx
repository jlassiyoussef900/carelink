import type { Metadata } from "next";
import { RequireAuth } from "@/components/require-auth";
import { muted, narrowContainer, page, pageTitle } from "@/lib/doctor-theme";
import { OwnClinics } from "./own-clinics";

export const metadata: Metadata = { title: "Ma clinique | CareLink" };

export default function DoctorClinicPage() {
  return (
    <RequireAuth roles={["doctor"]}>
      <main lang="fr" className={page}>
        <div className={narrowContainer}>
          <h1 className={pageTitle}>Ma clinique</h1>
          <p className={`mt-3 text-lg ${muted}`}>
            Une clinique peut vous inviter à rejoindre ses médecins. Vous
            décidez, et vous pouvez partir à tout moment.
          </p>
          <OwnClinics />
        </div>
      </main>
    </RequireAuth>
  );
}
