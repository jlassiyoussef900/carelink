"use client";

import Link from "next/link";
import { useState } from "react";
import { LoadProblem } from "@/components/load-problem";
import { card, field, link, muted, title } from "@/lib/doctor-theme";
import type { ManagedPharmacy, OwnPharmacy } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { OpenBadge, openingLines } from "../pharmacies/opening";
import { DutyPlanner } from "./duty-planner";
import { HoursEditor } from "./hours-editor";
import { StockManager } from "./stock-manager";

/** The pharmacies of the pharmacist, then the one chosen. */
export function PharmacyDesk() {
  const mine = useApi<OwnPharmacy[]>("/pharmacies/mine");
  const [chosen, setChosen] = useState<string>();

  if (mine.failed) return <LoadProblem onRetry={mine.reload} />;
  if (!mine.data)
    return (
      <p role="status" className="mt-6">
        Chargement…
      </p>
    );
  if (mine.data.length === 0) {
    return (
      <p className="mt-6 text-lg">
        Votre compte n’est rattaché à aucune pharmacie. Demandez à
        l’administrateur de CareLink de vous ajouter.
      </p>
    );
  }
  const id = chosen ?? mine.data[0].id;
  return (
    <>
      {mine.data.length > 1 && (
        <label className="mt-6 block font-semibold">
          Pharmacie
          <select
            value={id}
            onChange={(event) => setChosen(event.target.value)}
            className={`${field} mt-1 block w-full max-w-md font-normal`}
          >
            {mine.data.map((pharmacy) => (
              <option key={pharmacy.id} value={pharmacy.id}>
                {pharmacy.name}, {pharmacy.city.name}
              </option>
            ))}
          </select>
        </label>
      )}
      <ManagePharmacy key={id} id={id} />
    </>
  );
}

function ManagePharmacy({ id }: { id: string }) {
  const managed = useApi<ManagedPharmacy>(`/pharmacies/${id}/manage`);
  const [notice, setNotice] = useState("");

  if (managed.failed) return <LoadProblem onRetry={managed.reload} />;
  const pharmacy = managed.data;
  if (!pharmacy)
    return (
      <p role="status" className="mt-6">
        Chargement…
      </p>
    );
  const lines = openingLines(pharmacy);
  const update = (changes: Partial<ManagedPharmacy>, message: string) => {
    managed.setData({ ...pharmacy, ...changes });
    setNotice(message);
  };

  return (
    <>
      <section
        className={`${card} mt-6 flex flex-wrap items-start justify-between gap-4`}
      >
        <div className="min-w-0 flex-1 basis-64">
          <h2 className={`${title} text-2xl`}>{pharmacy.name}</h2>
          <p className={`mt-1 ${muted}`}>
            {pharmacy.address}, {pharmacy.city.name}
          </p>
          <p className="mt-2">
            <Link href={`/pharmacies/${pharmacy.id}`} className={link}>
              Voir la page publique
            </Link>
          </p>
        </div>
        <div className="flex flex-col items-start gap-2 sm:items-end">
          <OpenBadge {...pharmacy} />
          {lines.map((line) => (
            <p key={line} className={`text-sm ${muted}`}>
              {line}
            </p>
          ))}
        </div>
      </section>
      {/* Says out loud what was just saved. */}
      <p role="status" className="sr-only">
        {notice}
      </p>
      <div className="mt-6 grid items-start gap-6 lg:grid-cols-2">
        <StockManager
          pharmacyId={pharmacy.id}
          stock={pharmacy.stock}
          onChange={(stock, message) => update({ stock }, message)}
        />
        <div className="grid gap-6">
          <HoursEditor
            pharmacyId={pharmacy.id}
            hours={pharmacy.hours}
            onSaved={(saved) => {
              update(saved, "Horaires enregistrés.");
            }}
          />
          <DutyPlanner
            pharmacyId={pharmacy.id}
            duties={pharmacy.duties}
            onChange={(duties, message) => {
              update({ duties }, message);
              // "De garde" and "Ouverte" are worked out by the server.
              managed.reload();
            }}
          />
        </div>
      </div>
    </>
  );
}
