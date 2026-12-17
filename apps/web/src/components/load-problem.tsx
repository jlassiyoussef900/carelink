"use client";

import { secondaryButton } from "@/lib/doctor-theme";

export function LoadProblem({ onRetry }: { onRetry: () => void }) {
  return (
    <div role="alert" className="mt-8">
      <p>Le service ne répond pas. Réessayez dans un instant.</p>
      <button onClick={onRetry} className={`${secondaryButton} mt-4`}>
        Réessayer
      </button>
    </div>
  );
}
