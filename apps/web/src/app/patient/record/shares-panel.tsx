"use client";

import Link from "next/link";
import { useState } from "react";
import { explain } from "@/components/medical-record/entry-text";
import { LoadProblem } from "@/components/load-problem";
import { usePatientApi, usePerson } from "@/lib/acting-for";
import {
  badNotice,
  card,
  cardTitle,
  dangerButton,
  goodNotice,
  link,
  muted,
  primaryButton,
} from "@/lib/doctor-theme";
import type { RecordShares } from "@/lib/types";
import { useApi } from "@/lib/use-api";

/** Only the patient, or the guardian of a child, decides who sees a record. */
export function SharesPanel() {
  return usePerson()?.kind === "caregiver" ? null : <Shares />;
}

/** Who can see the record. Only doctors the patient consults are listed. */
function Shares() {
  const api = usePatientApi();
  const { data, failed, reload, setData } = useApi<RecordShares>(
    "/patients/me/record/shares",
  );
  const [busyId, setBusyId] = useState<string>();
  const [error, setError] = useState<string>();
  const [done, setDone] = useState("");

  async function toggle(doctor: RecordShares["doctors"][number]) {
    if (busyId) return;
    const name = `Dr ${doctor.firstName} ${doctor.lastName}`;
    const sharing = doctor.sharedAt === null;
    if (
      !sharing &&
      !window.confirm(
        `Retirer le partage avec ${name} ? Il ne verra plus votre dossier.`,
      )
    ) {
      return;
    }
    setBusyId(doctor.id);
    setError(undefined);
    setDone("");
    try {
      if (sharing) {
        await api("/patients/me/record/shares", {
          method: "POST",
          body: { doctorId: doctor.id },
        });
      } else {
        await api(`/patients/me/record/shares/${doctor.id}`, {
          method: "DELETE",
        });
      }
      setDone(
        sharing
          ? `Votre dossier est partagé avec ${name}.`
          : `${name} ne voit plus votre dossier.`,
      );
      // Shown at once; the reload below brings the exact date.
      setData(
        (current) =>
          current && {
            doctors: current.doctors.map((d) =>
              d.id === doctor.id
                ? { ...d, sharedAt: sharing ? new Date().toISOString() : null }
                : d,
            ),
          },
      );
    } catch (caught) {
      setError(explain(caught));
    }
    reload();
    setBusyId(undefined);
  }

  return (
    <section aria-labelledby="shares-title" className={`mt-6 ${card}`}>
      <h2 id="shares-title" className={cardTitle}>
        Partage avec mes médecins
      </h2>
      <p className={`mt-2 ${muted}`}>
        Un médecin ne voit votre dossier que si vous le partagez avec lui. Il
        peut alors y ajouter des informations. Vous pouvez retirer le partage à
        tout moment. Les secrétaires ne le voient jamais.
      </p>
      {error && (
        <p role="alert" className={`mt-4 ${badNotice}`}>
          {error}
        </p>
      )}
      <p role="status" className={done && `mt-4 ${goodNotice}`}>
        {done}
      </p>
      {!data ? (
        failed ? (
          <LoadProblem onRetry={reload} />
        ) : (
          <p role="status" className="mt-4">
            Chargement…
          </p>
        )
      ) : data.doctors.length === 0 ? (
        <p className={`mt-4 ${muted}`}>
          Vous pourrez partager votre dossier avec un médecin après avoir pris
          rendez-vous.{" "}
          <Link href="/doctors" className={link}>
            Trouver un médecin
          </Link>
        </p>
      ) : (
        <ul className="mt-3 divide-y divide-[#DCEBE8]">
          {data.doctors.map((doctor) => {
            const name = `Dr ${doctor.firstName} ${doctor.lastName}`;
            const shared = doctor.sharedAt !== null;
            return (
              <li
                key={doctor.id}
                className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3"
              >
                <div className="min-w-40 flex-1">
                  <p className="font-semibold">{name}</p>
                  <p className={muted}>
                    {doctor.specialty.name} ·{" "}
                    {shared
                      ? "Voit votre dossier"
                      : "Ne voit pas votre dossier"}
                  </p>
                </div>
                <button
                  onClick={() => toggle(doctor)}
                  aria-disabled={busyId !== undefined}
                  aria-label={`${shared ? "Retirer le partage" : "Partager"} : ${name}`}
                  className={shared ? dangerButton : primaryButton}
                >
                  {busyId === doctor.id
                    ? "Envoi…"
                    : shared
                      ? "Retirer le partage"
                      : "Partager"}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
