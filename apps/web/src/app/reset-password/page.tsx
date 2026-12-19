import type { Metadata } from "next";
import { card, narrowContainer, page, pageTitle } from "@/lib/doctor-theme";
import { ResetPassword } from "./reset-password";

export const metadata: Metadata = { title: "Nouveau mot de passe | CareLink" };

export default function ResetPasswordPage() {
  return (
    <main lang="fr" className={page}>
      <div className={narrowContainer}>
        <h1 className={pageTitle}>Nouveau mot de passe</h1>
        <div className={`mt-6 ${card}`}>
          <ResetPassword />
        </div>
      </div>
    </main>
  );
}
