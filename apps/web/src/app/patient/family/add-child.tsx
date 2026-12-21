"use client";

import { useState } from "react";
import { field, primaryButton, secondaryButton } from "@/lib/doctor-theme";
import type { Relationship } from "@/lib/types";
import { relationships } from "./labels";
import type { Run } from "./my-family";

const today = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Tunis" }).format(
    new Date(),
  );

const guardians: Relationship[] = ["parent", "sibling", "other"];

/** Creates the profile of a child, who has no account. */
export function AddChild({ busy, run }: { busy: boolean; run: Run }) {
  const [open, setOpen] = useState(false);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [relationship, setRelationship] = useState<Relationship>("parent");

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className={`${secondaryButton} mt-4`}
      >
        Ajouter un enfant
      </button>
    );
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const added = await run(
      {
        path: "/family/children",
        method: "POST",
        body: {
          firstName,
          lastName,
          dateOfBirth,
          relationship,
          guardianConfirmed: true,
        },
      },
      `Le profil de ${firstName} ${lastName} est créé.`,
    );
    if (!added) return;
    setOpen(false);
    setFirstName("");
    setLastName("");
    setDateOfBirth("");
  }

  return (
    <form
      onSubmit={submit}
      className="mt-4 grid gap-4 rounded-2xl border border-[#DCEBE8] bg-[#F4FAF8] p-4 sm:p-5"
    >
      <h3 className="text-lg font-semibold">Ajouter un enfant</h3>
      <p>
        Pour un enfant de moins de 18 ans, sans compte. Vous gérez ses
        rendez-vous, ses traitements et son dossier.
      </p>
      <label className="grid gap-1">
        <span className="font-semibold">Prénom</span>
        <input
          required
          autoFocus
          maxLength={100}
          autoComplete="off"
          value={firstName}
          onChange={(event) => setFirstName(event.target.value)}
          className={field}
        />
      </label>
      <label className="grid gap-1">
        <span className="font-semibold">Nom</span>
        <input
          required
          maxLength={100}
          autoComplete="off"
          value={lastName}
          onChange={(event) => setLastName(event.target.value)}
          className={field}
        />
      </label>
      <label className="grid gap-1">
        <span className="font-semibold">Date de naissance</span>
        <input
          type="date"
          required
          max={today()}
          value={dateOfBirth}
          onChange={(event) => setDateOfBirth(event.target.value)}
          className={field}
        />
      </label>
      <label className="grid gap-1">
        <span className="font-semibold">Vous êtes</span>
        <select
          value={relationship}
          onChange={(event) =>
            setRelationship(event.target.value as Relationship)
          }
          className={field}
        >
          {guardians.map((value) => (
            <option key={value} value={value}>
              {relationships[value]}
            </option>
          ))}
        </select>
      </label>
      <label className="flex items-start gap-3">
        <input type="checkbox" required className="mt-1 size-5 shrink-0" />
        Je confirme être son représentant légal.
      </label>
      <div className="flex flex-wrap gap-2">
        <button aria-disabled={busy} className={primaryButton}>
          Créer le profil
        </button>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className={secondaryButton}
        >
          Annuler
        </button>
      </div>
    </form>
  );
}
