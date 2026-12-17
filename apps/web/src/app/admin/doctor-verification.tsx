"use client";

import { useState } from "react";
import { LoadProblem } from "@/components/load-problem";
import { api } from "@/lib/api";
import {
  badNotice,
  card,
  cardTitle,
  dangerButton,
  goodNotice,
  muted,
  primaryButton,
  secondaryButton,
} from "@/lib/doctor-theme";
import type { AdminDoctor, VerificationStatus } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { dateFormat, explain } from "./messages";

const tabs: { status: VerificationStatus; label: string }[] = [
  { status: "pending", label: "À vérifier" },
  { status: "verified", label: "Vérifiés" },
  { status: "rejected", label: "Refusés" },
];

const empty: Record<VerificationStatus, string> = {
  pending: "Aucun médecin n’attend de vérification.",
  verified: "Aucun médecin vérifié.",
  rejected: "Aucun médecin refusé.",
};

type Report = {
  setDone: (text: string) => void;
  setError: (text: string) => void;
};

export function DoctorVerification() {
  const [status, setStatus] = useState<VerificationStatus>("pending");
  const [done, setDone] = useState("");
  const [error, setError] = useState("");

  return (
    <section aria-labelledby="doctors-title" className={card}>
      <h2 id="doctors-title" className={cardTitle}>
        Médecins
      </h2>
      <div
        role="group"
        aria-label="Statut"
        className="mt-4 flex flex-wrap gap-2"
      >
        {tabs.map((tab) => (
          <button
            key={tab.status}
            aria-pressed={status === tab.status}
            onClick={() => {
              setStatus(tab.status);
              setDone("");
              setError("");
            }}
            className={status === tab.status ? primaryButton : secondaryButton}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {error && (
        <p role="alert" className={`mt-4 ${badNotice}`}>
          {error}
        </p>
      )}
      <p role="status" className={done ? `mt-4 ${goodNotice}` : undefined}>
        {done}
      </p>

      {/* A new list for each tab, so the old one is never shown under it. */}
      <DoctorList
        key={status}
        status={status}
        setDone={setDone}
        setError={setError}
      />
    </section>
  );
}

function DoctorList({
  status,
  setDone,
  setError,
}: Report & { status: VerificationStatus }) {
  const { data, setData, failed, reload } = useApi<AdminDoctor[]>(
    `/admin/doctors?status=${status}`,
  );
  const [busyId, setBusyId] = useState<string>();

  async function decide(doctor: AdminDoctor, next: VerificationStatus) {
    if (busyId) return;
    const name = `Dr ${doctor.user.firstName} ${doctor.user.lastName}`;
    if (
      next === "rejected" &&
      !window.confirm(`Refuser le profil de ${name} ? Il ne sera plus visible.`)
    ) {
      return;
    }
    setBusyId(doctor.id);
    setDone("");
    setError("");
    try {
      await api(`/admin/doctors/${doctor.id}/verification`, {
        method: "PATCH",
        body: { status: next },
      });
      // It now belongs to another tab.
      setData(data?.filter((row) => row.id !== doctor.id));
      setDone(
        next === "verified"
          ? doctor.user.status === "suspended"
            ? `${name} est vérifié, mais son compte est suspendu : il reste invisible.`
            : `${name} est vérifié et visible dans la recherche.`
          : `Le profil de ${name} est refusé.`,
      );
    } catch (caught) {
      setError(explain(caught));
    } finally {
      setBusyId(undefined);
    }
  }

  return (
    <>
      {failed ? (
        <LoadProblem onRetry={reload} />
      ) : !data ? (
        <p className="mt-4">Chargement…</p>
      ) : data.length === 0 ? (
        <p className={`mt-4 ${muted}`}>{empty[status]}</p>
      ) : (
        <ul className="mt-4 divide-y divide-[#DCEBE8]">
          {data.map((doctor) => (
            <li
              key={doctor.id}
              className="flex flex-wrap items-center justify-between gap-4 py-4"
            >
              <div className="min-w-0">
                <p className="font-semibold">
                  Dr {doctor.user.firstName} {doctor.user.lastName}
                  {doctor.user.status === "suspended" && " (compte suspendu)"}
                </p>
                <p className={`break-words ${muted}`}>
                  {doctor.specialty.name} · {doctor.city.name} (
                  {doctor.city.governorate}) · {doctor.user.email}
                </p>
                <p className={muted}>
                  N° d’inscription : <strong>{doctor.licenseNumber}</strong> ·
                  inscrit le {dateFormat.format(new Date(doctor.createdAt))}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {status !== "verified" && (
                  <button
                    onClick={() => decide(doctor, "verified")}
                    aria-disabled={busyId !== undefined}
                    className={primaryButton}
                  >
                    Vérifier
                  </button>
                )}
                {status !== "rejected" && (
                  <button
                    onClick={() => decide(doctor, "rejected")}
                    aria-disabled={busyId !== undefined}
                    className={dangerButton}
                  >
                    {status === "verified"
                      ? "Retirer la vérification"
                      : "Refuser"}
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
