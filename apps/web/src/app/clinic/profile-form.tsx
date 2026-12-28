"use client";

import type { FormEvent } from "react";
import { api } from "@/lib/api";
import {
  card,
  cardTitle,
  field,
  muted,
  primaryButton,
} from "@/lib/doctor-theme";
import type { PartProps } from "./clinic-desk";

export function ProfileForm({ clinic, busy, run }: PartProps) {
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = Object.fromEntries(new FormData(event.currentTarget));
    void run(
      () => api(`/clinics/${clinic.id}/profile`, { method: "PUT", body }),
      "Page enregistrée",
    );
  }
  return (
    <section aria-labelledby="profile-title" className={card}>
      <h2 id="profile-title" className={cardTitle}>
        Page publique
      </h2>
      <p className={`mt-1 ${muted}`}>
        Pour changer le nom, demandez à l’administrateur de CareLink.
      </p>
      <form onSubmit={save} className="mt-4 grid gap-4">
        <label className="grid gap-1 font-semibold">
          Adresse
          <input
            name="address"
            required
            maxLength={200}
            defaultValue={clinic.address}
            className={`${field} w-full min-w-0 font-normal`}
          />
        </label>
        <label className="grid gap-1 font-semibold">
          Téléphone (facultatif)
          <input
            name="phone"
            type="tel"
            maxLength={20}
            pattern="\+?[0-9 ]{8,20}"
            title="Par exemple +216 71 000 000"
            defaultValue={clinic.phone ?? ""}
            className={`${field} w-full min-w-0 font-normal`}
          />
        </label>
        <label className="grid gap-1 font-semibold">
          Présentation (facultatif)
          <textarea
            name="presentation"
            rows={4}
            maxLength={1000}
            defaultValue={clinic.presentation ?? ""}
            className={`${field} w-full min-w-0 font-normal`}
          />
        </label>
        <button type="submit" aria-disabled={busy} className={primaryButton}>
          Enregistrer la page
        </button>
      </form>
    </section>
  );
}
