"use client";

import { useState, type FormEvent } from "react";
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
import type { AdminUser } from "@/lib/types";
import { explain } from "./messages";

export function NewSecretary() {
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState("");
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form)) as Record<
      string,
      string
    >;
    setBusy(true);
    setDone("");
    setError("");
    try {
      const created = await api<AdminUser>("/admin/secretaries", {
        method: "POST",
        body: values,
      });
      form.reset();
      setDone(
        `Compte créé pour ${created.firstName} ${created.lastName}. Donnez-lui l’email ${created.email} et le mot de passe choisi.`,
      );
    } catch (caught) {
      setError(explain(caught));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby="secretary-title" className={card}>
      <h2 id="secretary-title" className={cardTitle}>
        Créer un compte secrétaire
      </h2>
      <p className={`mt-2 ${muted}`}>
        Personne ne peut s’inscrire comme secrétaire. Le médecin l’ajoute
        ensuite avec cet email, sur sa page « Secrétaires ».
      </p>
      <form onSubmit={submit} className="mt-4 grid gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="grid gap-1">
            <span className="font-semibold">Prénom</span>
            <input
              name="firstName"
              required
              maxLength={100}
              className={field}
            />
          </label>
          <label className="grid gap-1">
            <span className="font-semibold">Nom</span>
            <input name="lastName" required maxLength={100} className={field} />
          </label>
        </div>
        <label className="grid gap-1">
          <span className="font-semibold">Email</span>
          <input
            name="email"
            type="email"
            required
            maxLength={254}
            autoComplete="off"
            className={field}
          />
        </label>
        <label className="grid gap-1">
          <span className="font-semibold">Mot de passe de départ</span>
          <input
            name="password"
            type="password"
            required
            minLength={8}
            maxLength={72}
            autoComplete="new-password"
            aria-describedby="password-hint"
            className={field}
          />
          <span id="password-hint" className={muted}>
            8 à 72 caractères.
          </span>
        </label>
        {error && (
          <p role="alert" className={badNotice}>
            {error}
          </p>
        )}
        <p role="status" className={done ? goodNotice : undefined}>
          {done}
        </p>
        <button type="submit" aria-disabled={busy} className={primaryButton}>
          {busy ? "Création…" : "Créer le compte"}
        </button>
      </form>
    </section>
  );
}
