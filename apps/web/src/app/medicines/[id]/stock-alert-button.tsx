"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import {
  badNotice,
  goodNotice,
  link,
  primaryButton,
  secondaryButton,
} from "@/lib/doctor-theme";
import type { StockAlert } from "@/lib/types";

/**
 * "Me prévenir quand il revient", shown when no pharmacy has the medicine.
 * Only for a patient, for themselves: nobody else sees who waits.
 */
export function StockAlertButton({ medicineId }: { medicineId: string }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const isPatient = user?.roles.includes("patient") ?? false;
  const [waiting, setWaiting] = useState<boolean>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isPatient) return;
    let ignore = false;
    api<StockAlert[]>("/stock-alerts").then(
      (alerts) =>
        !ignore &&
        setWaiting(alerts.some(({ medicine }) => medicine.id === medicineId)),
      // Without the list, the button still works: asking twice changes nothing.
      () => !ignore && setWaiting(false),
    );
    return () => {
      ignore = true;
    };
  }, [isPatient, medicineId]);

  if (loading) return null;
  if (!user) {
    return (
      <p className="mt-3">
        <Link
          href={`/login?next=${encodeURIComponent(`/medicines/${medicineId}`)}`}
          className={link}
        >
          Se connecter pour être prévenu
        </Link>
      </p>
    );
  }
  if (!isPatient || waiting === undefined) return null;

  async function toggle() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await api(`/stock-alerts/${medicineId}`, {
        method: waiting ? "DELETE" : "PUT",
      });
      setWaiting(!waiting);
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 409) {
        setError(caught.message);
        // A pharmacy may have it now: show where.
        router.refresh();
      } else if (caught instanceof ApiError && caught.status === 401) {
        setError("Votre session a expiré. Reconnectez-vous.");
      } else {
        setError("Le service ne répond pas. Réessayez dans un instant.");
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-4">
      <div role="status">
        {waiting && (
          <p className={goodNotice}>
            Nous vous préviendrons dès qu’une pharmacie en a.
          </p>
        )}
      </div>
      <div role="alert">
        {error && <p className={`mt-3 ${badNotice}`}>{error}</p>}
      </div>
      <button
        type="button"
        onClick={toggle}
        aria-disabled={busy}
        className={`mt-3 ${waiting ? secondaryButton : primaryButton}`}
      >
        {waiting ? "Ne plus me prévenir" : "Me prévenir quand il revient"}
      </button>
    </div>
  );
}
