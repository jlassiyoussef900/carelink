"use client";

import { useState } from "react";
import { field, primaryButton, secondaryButton } from "@/lib/doctor-theme";
import type { Can, Relationship } from "@/lib/types";
import { AccessSwitches } from "./access-switches";
import { areas, relationships } from "./labels";
import type { Run } from "./my-family";

const nothing: Can = { appointments: false, treatments: false, record: false };

/** Asks someone with a patient account to help. All accesses start closed. */
export function InviteCaregiver({ busy, run }: { busy: boolean; run: Run }) {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [relationship, setRelationship] = useState<Relationship>("child");
  const [can, setCan] = useState(nothing);
  const [missing, setMissing] = useState(false);

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className={`${secondaryButton} mt-4`}
      >
        Inviter un proche
      </button>
    );
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const none = !areas.some(({ key }) => can[key]);
    setMissing(none);
    if (none) return;
    const invited = await run(
      {
        path: "/family/caregivers",
        method: "POST",
        body: { email, relationship, can },
      },
      "Invitation envoyée. L’accès s’ouvre quand elle est acceptée.",
    );
    if (!invited) return;
    setOpen(false);
    setEmail("");
    setCan(nothing);
  }

  return (
    <form
      onSubmit={submit}
      className="mt-4 grid gap-4 rounded-2xl border border-[#DCEBE8] bg-[#F4FAF8] p-4 sm:p-5"
    >
      <h3 className="text-lg font-semibold">Inviter un proche</h3>
      <label className="grid gap-1">
        <span className="font-semibold">E-mail de son compte patient</span>
        <input
          type="email"
          required
          autoFocus
          maxLength={254}
          autoComplete="off"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className={field}
        />
      </label>
      <label className="grid gap-1">
        <span className="font-semibold">Cette personne est votre</span>
        <select
          value={relationship}
          onChange={(event) =>
            setRelationship(event.target.value as Relationship)
          }
          className={field}
        >
          {Object.entries(relationships).map(([value, text]) => (
            <option key={value} value={value}>
              {text}
            </option>
          ))}
        </select>
      </label>
      <AccessSwitches
        legend="Cette personne pourra"
        value={can}
        onChange={setCan}
      />
      {missing && (
        <p role="alert" className="text-red-800">
          Choisissez au moins un accès.
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <button aria-disabled={busy} className={primaryButton}>
          Envoyer l’invitation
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
