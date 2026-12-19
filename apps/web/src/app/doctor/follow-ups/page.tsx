import type { Metadata } from "next";
import { RequireAuth } from "@/components/require-auth";
import { muted, narrowContainer, page, pageTitle } from "@/lib/doctor-theme";
import { FollowUps } from "./follow-ups";

export const metadata: Metadata = { title: "Suivis et patients | CareLink" };

export default function FollowUpsPage() {
  return (
    <RequireAuth roles={["doctor"]}>
      <main lang="fr" className={page}>
        <div className={narrowContainer}>
          <h1 className={pageTitle}>Suivis et patients</h1>
          <p className={`mt-3 text-lg ${muted}`}>
            Les suivis notés après vos consultations, et la liste de vos
            patients avec le minimum d’informations.
          </p>
          <FollowUps />
        </div>
      </main>
    </RequireAuth>
  );
}
