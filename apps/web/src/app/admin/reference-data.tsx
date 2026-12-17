"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { api } from "@/lib/api";
import {
  badNotice,
  card,
  cardTitle,
  field,
  goodNotice,
  muted,
  primaryButton,
} from "@/lib/doctor-theme";
import { explain } from "./messages";

export function ReferenceData() {
  return (
    <section aria-labelledby="reference-title" className={card}>
      <h2 id="reference-title" className={cardTitle}>
        Spécialités et villes
      </h2>
      <p className={`mt-2 ${muted}`}>
        On peut seulement en ajouter : les médecins utilisent celles qui
        existent.
      </p>
      <AddForm
        title="Nouvelle spécialité"
        path="/admin/specialties"
        done={(name) => `La spécialité « ${name} » est ajoutée.`}
      >
        <TextField name="name" label="Nom (en français)" />
        <TextField
          name="nameAr"
          label="Nom en arabe (facultatif)"
          optional
          dir="rtl"
        />
      </AddForm>
      <AddForm
        title="Nouvelle ville"
        path="/admin/cities"
        done={(name) => `La ville « ${name} » est ajoutée.`}
      >
        <TextField name="name" label="Nom" />
        <TextField name="governorate" label="Gouvernorat" />
        <TextField
          name="nameAr"
          label="Nom en arabe (facultatif)"
          optional
          dir="rtl"
        />
      </AddForm>
    </section>
  );
}

function TextField({
  name,
  label,
  optional,
  dir,
}: {
  name: string;
  label: string;
  optional?: boolean;
  dir?: "rtl";
}) {
  return (
    <label className="grid gap-1">
      <span className="font-semibold">{label}</span>
      <input
        name={name}
        required={!optional}
        maxLength={100}
        dir={dir}
        className={field}
      />
    </label>
  );
}

function AddForm({
  title,
  path,
  done: doneText,
  children,
}: {
  title: string;
  path: string;
  done: (name: string) => string;
  children: ReactNode;
}) {
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState("");
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const body = Object.fromEntries(new FormData(form));
    setBusy(true);
    setDone("");
    setError("");
    try {
      const created = await api<{ name: string }>(path, {
        method: "POST",
        body,
      });
      form.reset();
      setDone(doneText(created.name));
    } catch (caught) {
      setError(explain(caught));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-6 grid gap-3">
      <h3 className="text-lg font-semibold">{title}</h3>
      {children}
      {error && (
        <p role="alert" className={badNotice}>
          {error}
        </p>
      )}
      <p role="status" className={done ? goodNotice : undefined}>
        {done}
      </p>
      <button type="submit" aria-disabled={busy} className={primaryButton}>
        Ajouter
      </button>
    </form>
  );
}
