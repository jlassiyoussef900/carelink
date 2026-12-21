"use client";

import { useRef, useState, type FormEvent } from "react";
import { flushSync } from "react-dom";
import { api, ApiError } from "@/lib/api";
import {
  badNotice,
  dangerButton,
  field,
  secondaryButton,
} from "@/lib/doctor-theme";

function explain(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 401)
      return "Votre session a expiré. Reconnectez-vous.";
    if (error.status === 429)
      return "Trop d’essais. Attendez une minute, puis réessayez.";
    if ([403, 409].includes(error.status)) return `${error.message}.`;
  }
  return "Votre compte n’a pas été supprimé. Réessayez dans un instant.";
}

export function DeleteAccount() {
  const [open, setOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const message = useRef<HTMLParagraphElement>(null);

  async function remove(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (deleting) return;
    const password = new FormData(event.currentTarget).get("password");
    setDeleting(true);
    setError("");
    try {
      await api("/account/delete", { method: "POST", body: { password } });
      // A full load, so nothing of the account stays in the page.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign("/account/deleted");
    } catch (caught) {
      // Drawn at once, so there is a message to move the focus to.
      flushSync(() => {
        setError(explain(caught));
        setDeleting(false);
      });
      message.current?.focus();
    }
  }

  return (
    <>
      <p className="mt-3">C’est définitif :</p>
      <ul className="mt-1 grid list-disc gap-1 pl-6">
        <li>
          votre nom, votre e-mail, votre téléphone et votre photo sont effacés ;
        </li>
        <li>
          vos documents, vos traitements et ce que vous avez écrit dans votre
          dossier sont supprimés ;
        </li>
        <li>vos rendez-vous à venir sont annulés ;</li>
        <li>vos médecins et vos proches n’ont plus aucun accès.</li>
      </ul>
      <p className="mt-3">
        Vos consultations passées restent chez le médecin, sans votre nom.
      </p>
      {open ? (
        <form onSubmit={remove} className="mt-4 grid gap-4">
          {error && (
            <p
              ref={message}
              tabIndex={-1}
              role="alert"
              className={badNotice}
            >
              {error}
            </p>
          )}
          <label className="grid max-w-sm gap-1">
            <span className="font-semibold">Votre mot de passe</span>
            <input
              name="password"
              type="password"
              required
              autoFocus
              maxLength={72}
              autoComplete="current-password"
              className={field}
            />
          </label>
          <div className="flex flex-wrap gap-2">
            <button aria-disabled={deleting} className={dangerButton}>
              {deleting ? "Suppression…" : "Supprimer définitivement"}
            </button>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setError("");
              }}
              className={secondaryButton}
            >
              Garder mon compte
            </button>
          </div>
        </form>
      ) : (
        <button
          onClick={() => setOpen(true)}
          className={`mt-4 ${dangerButton}`}
        >
          Supprimer mon compte
        </button>
      )}
    </>
  );
}
