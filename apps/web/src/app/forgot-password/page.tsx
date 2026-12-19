import type { Metadata } from "next";
import { card, narrowContainer, page, pageTitle } from "@/lib/doctor-theme";
import { ForgotPassword } from "./forgot-password";

export const metadata: Metadata = { title: "Mot de passe oublié | CareLink" };

export default function ForgotPasswordPage() {
  return (
    <main lang="fr" className={page}>
      <div className={narrowContainer}>
        <h1 className={pageTitle}>Mot de passe oublié</h1>
        <div className={`mt-6 ${card}`}>
          <ForgotPassword />
        </div>
      </div>
    </main>
  );
}
