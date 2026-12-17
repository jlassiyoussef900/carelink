"use client";

import { useState } from "react";
import { AppointmentsBoard } from "@/components/appointments-board";
import { LoadProblem } from "@/components/load-problem";
import { field, muted, waitNotice } from "@/lib/doctor-theme";
import type { SecretaryDoctor } from "@/lib/types";
import { useApi } from "@/lib/use-api";

export function FrontDesk() {
  const {
    data: doctors,
    failed,
    reload,
  } = useApi<SecretaryDoctor[]>("/secretary/doctors");
  const [chosenId, setChosenId] = useState<string>();

  if (failed) return <LoadProblem onRetry={reload} />;
  if (!doctors) {
    return (
      <p role="status" className="mt-8">
        Chargement…
      </p>
    );
  }
  const doctor = doctors.find(({ id }) => id === chosenId) ?? doctors[0];
  if (!doctor) {
    return (
      <p className={`mt-6 ${waitNotice}`}>
        Aucun médecin ne vous a encore ajouté. Donnez-lui l’adresse e-mail de
        votre compte : il l’ajoute dans « Mes secrétaires ».
      </p>
    );
  }

  return (
    <>
      {doctors.length === 1 ? (
        <p className={`mt-2 text-lg ${muted}`}>
          Cabinet du {doctorName(doctor)}
        </p>
      ) : (
        <div className="mt-5">
          <label htmlFor="doctor" className="font-semibold">
            Médecin
          </label>
          <select
            id="doctor"
            value={doctor.id}
            onChange={(event) => setChosenId(event.target.value)}
            className={`${field} mt-1.5 block w-full max-w-md`}
          >
            {doctors.map((option) => (
              <option key={option.id} value={option.id}>
                {doctorName(option)}, {option.specialty.name}
              </option>
            ))}
          </select>
        </div>
      )}
      {/* The key starts a fresh board, so two doctors are never mixed. */}
      <AppointmentsBoard
        key={doctor.id}
        path={`/secretary/doctors/${doctor.id}/dashboard`}
        dayTitle="La journée"
      />
    </>
  );
}

const doctorName = ({ firstName, lastName }: SecretaryDoctor) =>
  `Dr ${firstName} ${lastName}`;
