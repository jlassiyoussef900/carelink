import type { Metadata } from "next";
import { RequireAuth } from "@/components/require-auth";
import {
  muted,
  narrowContainer,
  page,
  pageTitle,
  waitNotice,
} from "@/lib/doctor-theme";
import { MyExpenses } from "./my-expenses";

export const metadata: Metadata = { title: "Mes dépenses | CareLink" };

export default function PatientExpensesPage() {
  return (
    <RequireAuth roles={["patient"]}>
      <main lang="fr" className={page}>
        <div className={narrowContainer}>
          <h1 className={pageTitle}>Mes dépenses</h1>
          <p className={`mt-2 ${muted}`}>
            Ce que vous avez payé pour votre santé et celle de vos enfants, et
            ce qui vous a été remboursé. Vous seul voyez cette page. Données
            fictives uniquement.
          </p>
          <p className={`mt-4 ${waitNotice}`}>
            Suivi personnel. CareLink n’est pas relié à la CNAM et n’envoie
            rien : vous notez vous-même où en est chaque demande.
          </p>
          <MyExpenses />
        </div>
      </main>
    </RequireAuth>
  );
}
