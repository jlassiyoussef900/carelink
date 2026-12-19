"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { api } from "@/lib/api";
import {
  badNotice,
  card,
  cardTitle,
  field,
  goodNotice,
  link,
  muted,
  primaryButton,
  secondaryButton,
} from "@/lib/doctor-theme";
import type { City, PharmacySearchResult } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { LoadProblem } from "@/components/load-problem";
import { explain } from "../messages";

type Account = { email: string; firstName: string; lastName: string };
type Created = { id: string; name: string; pharmacists: Account[] };

/** The four fields of a pharmacist account. `prefix` keeps ids unique. */
function AccountFields({ prefix }: { prefix: string }) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="grid gap-1">
          <span className="font-semibold">Prénom du pharmacien</span>
          <input name="firstName" required maxLength={100} className={field} />
        </label>
        <label className="grid gap-1">
          <span className="font-semibold">Nom du pharmacien</span>
          <input name="lastName" required maxLength={100} className={field} />
        </label>
      </div>
      <label className="grid gap-1">
        <span className="font-semibold">Email du pharmacien</span>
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
          aria-describedby={`${prefix}-password-hint`}
          className={field}
        />
        <span id={`${prefix}-password-hint`} className={muted}>
          8 à 72 caractères.
        </span>
      </label>
    </>
  );
}

const accountOf = (values: Record<string, string>) => ({
  firstName: values.firstName,
  lastName: values.lastName,
  email: values.email,
  password: values.password,
});
const told = (account: Account) =>
  `Donnez à ${account.firstName} ${account.lastName} l’email ${account.email} et le mot de passe choisi.`;

export function PharmacyAccounts() {
  const cities = useApi<City[]>("/cities");
  const list = useApi<PharmacySearchResult>("/pharmacies");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState("");
  const [error, setError] = useState("");

  async function create(event: FormEvent<HTMLFormElement>) {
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
      const created = await api<Created>("/pharmacies", {
        method: "POST",
        body: {
          name: values.name,
          cityId: Number(values.cityId),
          address: values.address,
          phone: values.phone,
          pharmacist: accountOf(values),
        },
      });
      form.reset();
      setDone(`${created.name} est créée. ${told(created.pharmacists[0])}`);
      list.reload();
    } catch (caught) {
      setError(explain(caught));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-8 grid items-start gap-6 lg:grid-cols-2">
      <section aria-labelledby="new-pharmacy" className={card}>
        <h2 id="new-pharmacy" className={cardTitle}>
          Créer une pharmacie
        </h2>
        {cities.failed ? (
          <LoadProblem onRetry={cities.reload} />
        ) : (
          <form onSubmit={create} className="mt-4 grid gap-4">
            <label className="grid gap-1">
              <span className="font-semibold">Nom de la pharmacie</span>
              <input name="name" required maxLength={120} className={field} />
            </label>
            <label className="grid gap-1">
              <span className="font-semibold">Ville</span>
              <select name="cityId" required defaultValue="" className={field}>
                <option value="" disabled>
                  {cities.data ? "Choisissez une ville" : "Chargement…"}
                </option>
                {cities.data?.map((city) => (
                  <option key={city.id} value={city.id}>
                    {city.name} ({city.governorate})
                  </option>
                ))}
              </select>
            </label>
            <label className="grid gap-1">
              <span className="font-semibold">Adresse</span>
              <input
                name="address"
                required
                maxLength={200}
                className={field}
              />
            </label>
            <label className="grid gap-1">
              <span className="font-semibold">Téléphone (facultatif)</span>
              <input
                name="phone"
                type="tel"
                maxLength={20}
                pattern="\+?[0-9 ]{8,20}"
                aria-describedby="phone-hint"
                className={field}
              />
              <span id="phone-hint" className={muted}>
                Par exemple +216 71 000 000.
              </span>
            </label>
            <AccountFields prefix="new" />
            {error && (
              <p role="alert" className={badNotice}>
                {error}
              </p>
            )}
            <p role="status" className={done ? goodNotice : undefined}>
              {done}
            </p>
            <button
              type="submit"
              aria-disabled={busy}
              className={primaryButton}
            >
              {busy ? "Création…" : "Créer la pharmacie et le compte"}
            </button>
          </form>
        )}
      </section>

      <section aria-labelledby="pharmacy-list" className={card}>
        <h2 id="pharmacy-list" className={cardTitle}>
          Pharmacies existantes
        </h2>
        {list.failed ? (
          <LoadProblem onRetry={list.reload} />
        ) : !list.data ? (
          <p role="status" className="mt-3">
            Chargement…
          </p>
        ) : list.data.items.length === 0 ? (
          <p className={`mt-3 ${muted}`}>Aucune pharmacie pour l’instant.</p>
        ) : (
          <>
            <ul className="mt-3 divide-y divide-[#DCEBE8]">
              {list.data.items.map((pharmacy) => (
                <ExistingPharmacy
                  key={pharmacy.id}
                  id={pharmacy.id}
                  name={pharmacy.name}
                  city={pharmacy.city.name}
                />
              ))}
            </ul>
            {list.data.total > list.data.items.length && (
              <p className={`mt-3 ${muted}`}>
                Les {list.data.items.length} premières sur {list.data.total}.{" "}
                <Link href="/pharmacies" className={link}>
                  Chercher une pharmacie
                </Link>
              </p>
            )}
          </>
        )}
      </section>
    </div>
  );
}

/** A pharmacy, with a form to give it one more pharmacist. */
function ExistingPharmacy({
  id,
  name,
  city,
}: {
  id: string;
  name: string;
  city: string;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState("");
  const [error, setError] = useState("");

  async function add(event: FormEvent<HTMLFormElement>) {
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
      const account = await api<Account>(`/pharmacies/${id}/pharmacists`, {
        method: "POST",
        body: accountOf(values),
      });
      form.reset();
      setOpen(false);
      setDone(`Compte créé. ${told(account)}`);
    } catch (caught) {
      setError(explain(caught));
    } finally {
      setBusy(false);
    }
  }

  return (
    <li className="py-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <Link href={`/pharmacies/${id}`} className={link}>
            {name}
          </Link>
          <p className={`text-sm ${muted}`}>{city}</p>
        </div>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={`add-${id}`}
          onClick={() => setOpen(!open)}
          className={secondaryButton}
        >
          Ajouter un pharmacien<span className="sr-only"> à {name}</span>
        </button>
      </div>
      <p role="status" className={done ? `mt-2 ${goodNotice}` : undefined}>
        {done}
      </p>
      {open && (
        <form id={`add-${id}`} onSubmit={add} className="mt-3 grid gap-4">
          <AccountFields prefix={id} />
          {error && (
            <p role="alert" className={badNotice}>
              {error}
            </p>
          )}
          <button type="submit" aria-disabled={busy} className={primaryButton}>
            {busy ? "Création…" : "Créer le compte"}
          </button>
        </form>
      )}
    </li>
  );
}
