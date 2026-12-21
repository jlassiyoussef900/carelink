import type { Metadata } from "next";
import { RequireAuth } from "@/components/require-auth";
import { narrowContainer, page, pageTitle } from "@/lib/doctor-theme";
import { Account } from "./account";

export const metadata: Metadata = { title: "Mon compte | CareLink" };

export default function AccountPage() {
  return (
    <RequireAuth>
      <main lang="fr" className={page}>
        <div className={narrowContainer}>
          <h1 className={pageTitle}>Mon compte</h1>
          <Account />
        </div>
      </main>
    </RequireAuth>
  );
}
