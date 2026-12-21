"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import {
  badNotice,
  card,
  cardTitle,
  goodNotice,
  link,
  muted,
  secondaryButton,
} from "@/lib/doctor-theme";
import type { StockAlert } from "@/lib/types";

/**
 * The medicines the logged-in patient waits for ("Me prévenir quand il
 * revient"). Always their own, also when the page shows a family member.
 */
export function StockAlerts() {
  const [alerts, setAlerts] = useState<StockAlert[]>();
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState<string>();
  const [error, setError] = useState("");
  const [done, setDone] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    let ignore = false;
    api<StockAlert[]>("/stock-alerts").then(
      (loaded) => !ignore && setAlerts(loaded),
      () => !ignore && setFailed(true),
    );
    return () => {
      ignore = true;
    };
  }, []);

  async function stop({ medicine }: StockAlert) {
    if (busy) return;
    setBusy(medicine.id);
    setError("");
    setDone("");
    try {
      await api(`/stock-alerts/${medicine.id}`, { method: "DELETE" });
      setAlerts((list) => list?.filter((a) => a.medicine.id !== medicine.id));
      setDone(
        `Vous ne serez plus prévenu pour ${medicine.name} ${medicine.dosage}.`,
      );
      // The button is gone: keep the keyboard in this section.
      heading.current?.focus();
    } catch {
      setError("Le service ne répond pas. Réessayez dans un instant.");
    } finally {
      setBusy(undefined);
    }
  }

  // Nothing to show to someone who waits for nothing.
  if (failed || !alerts || (alerts.length === 0 && !done)) return null;

  return (
    <section aria-labelledby="stock-alerts" className={`${card} mt-8`}>
      <h2 id="stock-alerts" ref={heading} tabIndex={-1} className={cardTitle}>
        Médicaments attendus
      </h2>
      <p className={`mt-1 ${muted}`}>
        Vous recevrez une notification dès qu’une pharmacie de CareLink en a.
      </p>
      <div role="status">
        {done && <p className={`mt-3 ${goodNotice}`}>{done}</p>}
      </div>
      <div role="alert">
        {error && <p className={`mt-3 ${badNotice}`}>{error}</p>}
      </div>
      {alerts.length > 0 && (
        <ul className="mt-3 divide-y divide-[#E3E1D9]">
          {alerts.map((alert) => (
            <li
              key={alert.medicine.id}
              className="flex flex-wrap items-center justify-between gap-3 py-3"
            >
              <div className="min-w-0">
                <Link href={`/medicines/${alert.medicine.id}`} className={link}>
                  {alert.medicine.name} {alert.medicine.dosage}
                </Link>
                <p className={`text-sm ${muted}`}>
                  {alert.medicine.molecule}, {alert.medicine.form}
                </p>
              </div>
              <button
                type="button"
                onClick={() => stop(alert)}
                aria-disabled={busy === alert.medicine.id}
                aria-label={`Ne plus me prévenir pour ${alert.medicine.name} ${alert.medicine.dosage}`}
                className={secondaryButton}
              >
                Ne plus me prévenir
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
