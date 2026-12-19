import type { Metadata } from "next";
import { RequireAuth } from "@/components/require-auth";
import { muted, narrowContainer, page, pageTitle } from "@/lib/doctor-theme";
import { MyFamily } from "./my-family";

export const metadata: Metadata = { title: "Ma famille | CareLink" };

export default function FamilyPage() {
  return (
    <RequireAuth roles={["patient"]}>
      <main lang="fr" className={page}>
        <div className={narrowContainer}>
          <h1 className={pageTitle}>Ma famille</h1>
          <p className={`mt-3 text-lg ${muted}`}>
            Aidez vos proches, et choisissez qui peut vous aider.
          </p>
          <MyFamily />
        </div>
      </main>
    </RequireAuth>
  );
}
