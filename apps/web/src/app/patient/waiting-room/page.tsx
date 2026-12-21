import type { Metadata } from "next";
import { ForPerson } from "@/components/for-person";
import { RequireAuth } from "@/components/require-auth";
import { muted, narrowContainer, page, pageTitle } from "@/lib/doctor-theme";
import { WaitingRoom } from "./waiting-room";

export const metadata: Metadata = { title: "Salle d’attente | CareLink" };

export default function WaitingRoomPage() {
  return (
    <RequireAuth roles={["patient"]}>
      <main lang="fr" className={page}>
        <div className={narrowContainer}>
          <h1 className={pageTitle}>Salle d’attente</h1>
          <p className={`mt-2 ${muted}`}>
            Votre place chez le médecin aujourd’hui. La page se met à jour toute
            seule toutes les 30 secondes.
          </p>
          <ForPerson area="appointments">
            <WaitingRoom />
          </ForPerson>
        </div>
      </main>
    </RequireAuth>
  );
}
