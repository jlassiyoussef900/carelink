import type { Metadata } from "next";
import { muted, narrowContainer, page, pageTitle } from "@/lib/doctor-theme";
import { Outbox } from "./outbox";

export const metadata: Metadata = { title: "Messages de démonstration | CareLink" };

export default function OutboxPage() {
  return (
    <main lang="fr" className={page}>
      <div className={narrowContainer}>
        <h1 className={pageTitle}>Messages de démonstration</h1>
        <p className={`mt-3 text-lg ${muted}`}>
          CareLink n’envoie pas encore de vrais e-mails. Les derniers messages
          s’affichent ici, seulement sur l’ordinateur où tourne l’API.
        </p>
        <Outbox />
      </div>
    </main>
  );
}
