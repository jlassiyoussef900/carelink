"use client";

import { cardTitle, muted, primaryButton } from "@/lib/doctor-theme";

export default function DoctorError({ retry }: { retry: () => void }) {
  return (
    <div role="alert">
      <h1 className={cardTitle}>Le profil ne s’affiche pas</h1>
      <p className={`mt-2 ${muted}`}>
        Le service ne répond pas. Réessayez dans un instant.
      </p>
      <button
        onClick={() => retry()}
        className={`${primaryButton} mt-5`}
      >
        Réessayer
      </button>
    </div>
  );
}
