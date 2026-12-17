"use client";

import { useRef, useState, type FormEvent } from "react";
import { LoadProblem } from "@/components/load-problem";
import { api, ApiError } from "@/lib/api";
import {
  badNotice,
  card,
  cardTitle,
  dangerButton,
  field,
  goodNotice,
  muted,
  primaryButton,
} from "@/lib/doctor-theme";
import type { Secretary } from "@/lib/types";
import { useApi } from "@/lib/use-api";

function explain(error: unknown): string {
  switch (error instanceof ApiError && error.status) {
    case 400:
      return "Cette adresse e-mail n’est pas valide.";
    case 401:
      return "Votre session a expiré. Reconnectez-vous.";
    case 404:
      return "Aucun compte secrétaire n’a cette adresse. Vérifiez-la, et vérifiez que votre profil est rempli.";
    default:
      return "Le service ne répond pas. Réessayez dans un instant.";
  }
}

export function SecretariesEditor() {
  const {
    data: secretaries,
    setData,
    failed,
    reload,
  } = useApi<Secretary[]>("/doctors/me/secretaries");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [done, setDone] = useState("");
  const emailInput = useRef<HTMLInputElement>(null);
  const listTitle = useRef<HTMLHeadingElement>(null);

  if (failed) return <LoadProblem onRetry={reload} />;
  if (!secretaries) {
    return (
      <p role="status" className="mt-8">
        Chargement…
      </p>
    );
  }

  async function run(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError(undefined);
    setDone("");
    try {
      await action();
    } catch (caught) {
      setError(explain(caught));
    } finally {
      setBusy(false);
    }
  }

  function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const email = new FormData(form).get("email");
    return run(async () => {
      try {
        const added = await api<Secretary>("/doctors/me/secretaries", {
          method: "POST",
          body: { email },
        });
        setData((current = []) => [
          ...current.filter(({ id }) => id !== added.id),
          added,
        ]);
        setDone(`${added.firstName} ${added.lastName} est dans la liste.`);
        form.reset();
      } finally {
        emailInput.current?.focus();
      }
    });
  }

  function remove({ id, firstName, lastName }: Secretary) {
    const name = `${firstName} ${lastName}`;
    if (!window.confirm(`Retirer ${name} ? Vos rendez-vous lui seront cachés.`))
      return;
    return run(async () => {
      await api(`/doctors/me/secretaries/${id}`, { method: "DELETE" });
      setData((current = []) => current.filter((one) => one.id !== id));
      setDone(`${name} n’est plus dans la liste.`);
      // The button that was pressed is gone.
      listTitle.current?.focus({ preventScroll: true });
    });
  }

  return (
    <>
      <p role="status" className={done && `mt-6 ${goodNotice}`}>
        {done}
      </p>
      <section aria-labelledby="add-title" className={`${card} mt-6`}>
        <h2 id="add-title" className={cardTitle}>
          Ajouter une personne
        </h2>
        <form onSubmit={add} noValidate className="mt-4">
          <label htmlFor="email" className="font-semibold">
            Adresse e-mail de son compte secrétaire
          </label>
          <div className="mt-1.5 flex flex-wrap gap-2">
            <input
              ref={emailInput}
              id="email"
              name="email"
              type="email"
              autoComplete="off"
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? "secretary-error" : undefined}
              className={`${field} min-w-0 flex-1 basis-60`}
            />
            <button aria-disabled={busy} className={primaryButton}>
              Ajouter
            </button>
          </div>
          {error && (
            <p
              id="secretary-error"
              role="alert"
              className={`mt-3 ${badNotice}`}
            >
              {error}
            </p>
          )}
        </form>
      </section>

      <section aria-labelledby="list-title" className={`${card} mt-6`}>
        <h2 id="list-title" ref={listTitle} tabIndex={-1} className={cardTitle}>
          Dans la liste
        </h2>
        {secretaries.length === 0 ? (
          <p className={`mt-3 ${muted}`}>Personne pour le moment.</p>
        ) : (
          <ul className="mt-4 divide-y divide-[#DCEBE8] border-t border-[#DCEBE8]">
            {secretaries.map((secretary) => (
              <li
                key={secretary.id}
                className="flex flex-wrap items-center gap-3 py-4"
              >
                <div className="min-w-0 flex-1 basis-48">
                  <p className="text-lg font-semibold">
                    {secretary.firstName} {secretary.lastName}
                  </p>
                  <p className={`break-words ${muted}`}>{secretary.email}</p>
                </div>
                <button
                  onClick={() => remove(secretary)}
                  aria-disabled={busy}
                  aria-label={`Retirer ${secretary.firstName} ${secretary.lastName}`}
                  className={dangerButton}
                >
                  Retirer
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
