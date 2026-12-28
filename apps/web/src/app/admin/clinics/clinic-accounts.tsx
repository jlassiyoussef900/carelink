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
} from "@/lib/doctor-theme";
import type { City, ClinicSearchResult } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { LoadProblem } from "@/components/load-problem";
import { explain } from "../messages";

type Account = { email: string; firstName: string; lastName: string };
type Created = { id: string; name: string; users: Account[] };

/** The four fields of a clinic account. `prefix` keeps ids unique. */
function AccountFields({ prefix }: { prefix: string }) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="grid gap-1">
          <span className="font-semibold">Prénom de la personne</span>
          <input name="firstName" required maxLength={100} className={field} />
        </label>
        <label className="grid gap-1">
          <span className="font-semibold">Nom de la personne</span>
          <input name="lastName" required maxLength={100} className={field} />
        </label>
      </div>
      <label className="grid gap-1">
        <span className="font-semibold">Email de la personne</span>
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

export function ClinicAccounts() {
  const cities = useApi<City[]>("/cities");
  const list = useApi<ClinicSearchResult>("/clinics");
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
      const created = await api<Created>("/clinics", {
        method: "POST",
        body: {
          name: values.name,
          kind: values.kind,
          cityId: Number(values.cityId),
          address: values.address,
          phone: values.phone,
          user: accountOf(values),
        },
      });
      form.reset();
      setDone(`${created.name} est dans la liste. ${told(created.users[0])}`);
      list.reload();
    } catch (caught) {
      setError(explain(caught));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-8 grid items-start gap-6 lg:grid-cols-2">
      <section aria-labelledby="new-clinic" className={card}>
        <h2 id="new-clinic" className={cardTitle}>
          Créer une clinique ou un hôpital
        </h2>
        {cities.failed ? (
          <LoadProblem onRetry={cities.reload} />
        ) : (
          <form onSubmit={create} className="mt-4 grid gap-4">
            <label className="grid gap-1">
              <span className="font-semibold">Nom de l’établissement</span>
              <input name="name" required maxLength={120} className={field} />
            </label>
            <label className="grid gap-1">
              <span className="font-semibold">Type</span>
              <select name="kind" defaultValue="clinic" className={field}>
                <option value="clinic">Clinique</option>
                <option value="hospital">Hôpital</option>
              </select>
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
              {busy ? "Création…" : "Créer l’établissement et le compte"}
            </button>
          </form>
        )}
      </section>

      <section aria-labelledby="clinic-list" className={card}>
        <h2 id="clinic-list" className={cardTitle}>
          Établissements existants
        </h2>
        {list.failed ? (
          <LoadProblem onRetry={list.reload} />
        ) : !list.data ? (
          <p role="status" className="mt-3">
            Chargement…
          </p>
        ) : list.data.items.length === 0 ? (
          <p className={`mt-3 ${muted}`}>Aucun établissement pour l’instant.</p>
        ) : (
          <>
            <ul className="mt-3 divide-y divide-[#DCEBE8]">
              {list.data.items.map((clinic) => (
                <li key={clinic.id} className="py-3">
                  <Link href={`/clinics/${clinic.id}`} className={link}>
                    {clinic.name}
                  </Link>
                  <p className={`text-sm ${muted}`}>{clinic.city.name}</p>
                </li>
              ))}
            </ul>
            {list.data.total > list.data.items.length && (
              <p className={`mt-3 ${muted}`}>
                Les {list.data.items.length} premiers sur {list.data.total}.{" "}
                <Link href="/clinics" className={link}>
                  Chercher une clinique
                </Link>
              </p>
            )}
          </>
        )}
      </section>
    </div>
  );
}
