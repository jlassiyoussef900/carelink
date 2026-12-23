"use client";

import Link from "next/link";
import { useState } from "react";
import { LoadProblem } from "@/components/load-problem";
import {
  badNotice,
  card,
  field,
  goodNotice,
  link,
  muted,
  title,
} from "@/lib/doctor-theme";
import type { ManagedClinic, OwnClinic } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { Departments } from "./departments";
import { explain } from "./explain";
import { Members } from "./members";
import { ProfileForm } from "./profile-form";
import { Totals } from "./totals";

/** Runs a change, says how it went, then loads the clinic again. */
export type Run = (
  change: () => Promise<unknown>,
  done: string,
) => Promise<boolean>;
export type PartProps = { clinic: ManagedClinic; busy: boolean; run: Run };

/** The clinics of the account, then the one chosen. */
export function ClinicDesk() {
  const mine = useApi<{ clinics: OwnClinic[] }>("/clinics/mine");
  const [chosen, setChosen] = useState<string>();

  if (mine.failed) return <LoadProblem onRetry={mine.reload} />;
  if (!mine.data)
    return (
      <p role="status" className="mt-6">
        Chargement…
      </p>
    );
  const { clinics } = mine.data;
  if (clinics.length === 0) {
    return (
      <p className="mt-6 text-lg">
        Votre compte n’est rattaché à aucune clinique. Demandez à
        l’administrateur de CareLink de vous ajouter.
      </p>
    );
  }
  const id = chosen ?? clinics[0].id;
  return (
    <>
      {clinics.length > 1 && (
        <label className="mt-6 block font-semibold">
          Clinique
          <select
            value={id}
            onChange={(event) => setChosen(event.target.value)}
            className={`${field} mt-1 block w-full max-w-md font-normal`}
          >
            {clinics.map((clinic) => (
              <option key={clinic.id} value={clinic.id}>
                {clinic.name}, {clinic.city.name}
              </option>
            ))}
          </select>
        </label>
      )}
      <ManageClinic key={id} id={id} />
    </>
  );
}

function ManageClinic({ id }: { id: string }) {
  const managed = useApi<ManagedClinic>(`/clinics/${id}/manage`);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState("");
  const [error, setError] = useState("");
  /** Counts the changes, so the totals are loaded again too. */
  const [version, setVersion] = useState(0);

  if (managed.failed) return <LoadProblem onRetry={managed.reload} />;
  const clinic = managed.data;
  if (!clinic)
    return (
      <p role="status" className="mt-6">
        Chargement…
      </p>
    );

  const run: Run = async (change, message) => {
    if (busy) return false;
    setBusy(true);
    setDone("");
    setError("");
    try {
      await change();
      setDone(message);
      return true;
    } catch (caught) {
      setError(explain(caught));
      return false;
    } finally {
      setBusy(false);
      // Also after a refusal: the page may be out of date.
      managed.reload();
      setVersion((count) => count + 1);
    }
  };
  const part = { clinic, busy, run };

  return (
    <>
      <section className={`${card} mt-6`}>
        <h2 className={`${title} text-2xl`}>{clinic.name}</h2>
        <p className={`mt-1 ${muted}`}>
          {clinic.address}, {clinic.city.name}
        </p>
        <p className="mt-2">
          <Link
            href={`/clinics/${clinic.id}`}
            className={`${link} inline-flex min-h-11 items-center`}
          >
            Voir la page publique
          </Link>
        </p>
      </section>
      {/* Stays in sight: the button may be far down the page. */}
      <div className="sticky top-2 z-10">
        <p role="status" className={done && `${goodNotice} mt-4`}>
          {done}
        </p>
        {error && (
          <p role="alert" className={`${badNotice} mt-4`}>
            {error}
          </p>
        )}
      </div>
      <div className="mt-6 grid gap-6">
        <Totals key={version} clinicId={clinic.id} />
        <Members {...part} />
        <div className="grid items-start gap-6 lg:grid-cols-2">
          <Departments {...part} />
          <ProfileForm {...part} />
        </div>
      </div>
    </>
  );
}
