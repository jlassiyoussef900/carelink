"use client";

import { cardTitle, muted, primaryButton } from "@/lib/doctor-theme";

export default function ClinicError({ retry }: { retry: () => void }) {
  return (
    <div role="alert">
      <h1 className={cardTitle}>Cette page ne répond pas</h1>
      <p className={`mt-2 ${muted}`}>
        Le service ne répond pas. Réessayez dans un instant.
      </p>
      <button
        type="button"
        onClick={() => retry()}
        className={`${primaryButton} mt-5`}
      >
        Réessayer
      </button>
    </div>
  );
}
