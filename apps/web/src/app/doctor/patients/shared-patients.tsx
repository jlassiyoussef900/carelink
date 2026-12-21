"use client";

import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { formatDay } from "@/components/medical-record/entry-text";
import { RecordView } from "@/components/medical-record/record-view";
import { LoadProblem } from "@/components/load-problem";
import {
  avatar,
  card,
  initials,
  muted,
  secondaryButton,
  title,
} from "@/lib/doctor-theme";
import type { DoctorPatientRecord, SharedPatient } from "@/lib/types";
import { useApi } from "@/lib/use-api";

/** The list, or one patient's record. One page, so the menu stays static. */
export function SharedPatients() {
  const { data, failed, reload } = useApi<SharedPatient[]>(
    "/doctors/me/patients",
  );
  const [chosen, setChosen] = useState<SharedPatient>();
  const lastChosen = useRef<string>(undefined);

  function back() {
    flushSync(() => setChosen(undefined));
    // Back to the patient's button in the list.
    document.getElementById(`patient-${lastChosen.current}`)?.focus();
    reload();
  }

  if (chosen) {
    return (
      <div className="mt-6">
        <button onClick={back} className={secondaryButton}>
          Retour à la liste
        </button>
        <RecordView<DoctorPatientRecord>
          key={chosen.id}
          path={`/doctors/me/patients/${chosen.id}/record`}
          viewer="doctor"
          header={({ patient }) => (
            <div className="mt-6 flex items-center gap-4">
              <span
                aria-hidden="true"
                className={`${avatar} size-14 rounded-2xl text-xl`}
              >
                {initials(patient.firstName, patient.lastName)}
              </span>
              <div>
                <h2 className={`${title} text-2xl`}>
                  {patient.firstName} {patient.lastName}
                </h2>
                {patient.dateOfBirth && (
                  <p className={muted}>
                    Né(e) le {formatDay(patient.dateOfBirth)}
                  </p>
                )}
              </div>
            </div>
          )}
        />
      </div>
    );
  }

  if (!data) {
    return failed ? (
      <LoadProblem onRetry={reload} />
    ) : (
      <p role="status" className="mt-8">
        Chargement de vos patients…
      </p>
    );
  }

  return (
    <section aria-labelledby="patients-title" className={`mt-6 ${card}`}>
      <h2 id="patients-title" className="sr-only">
        Dossiers partagés avec vous
      </h2>
      {data.length === 0 ? (
        <p className={muted}>
          Aucun patient n’a encore partagé son dossier avec vous. Un patient le
          fait depuis « Mon dossier médical ».
        </p>
      ) : (
        <ul className="divide-y divide-[#DCEBE8]">
          {data.map((patient) => (
            <li
              key={patient.id}
              className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3"
            >
              <span
                aria-hidden="true"
                className={`${avatar} size-12 rounded-2xl`}
              >
                {initials(patient.firstName, patient.lastName)}
              </span>
              <div className="min-w-40 flex-1">
                <p className="text-lg font-semibold">
                  {patient.firstName} {patient.lastName}
                </p>
                <p className={muted}>
                  Partagé depuis le {formatDay(patient.sharedAt.slice(0, 10))}
                </p>
              </div>
              <button
                id={`patient-${patient.id}`}
                onClick={() => {
                  lastChosen.current = patient.id;
                  setChosen(patient);
                }}
                aria-label={`Ouvrir le dossier de ${patient.firstName} ${patient.lastName}`}
                className={secondaryButton}
              >
                Ouvrir le dossier
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
