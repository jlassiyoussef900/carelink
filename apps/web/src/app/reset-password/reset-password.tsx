"use client";

import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import { flushSync } from "react-dom";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import {
  badNotice,
  field,
  link,
  muted,
  primaryButton,
} from "@/lib/doctor-theme";

const BAD_LINK = "Ce lien ne fonctionne plus. Demandez-en un nouveau.";

function explain(error: unknown): string {
  const status = error instanceof ApiError ? error.status : 0;
  if (status === 400) return BAD_LINK;
  if (status === 429)
    return "Trop d’essais. Attendez une minute, puis réessayez.";
  return "Le service ne répond pas. Réessayez dans un instant.";
}

export function ResetPassword() {
  const { refresh } = useAuth();
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const message = useRef<HTMLDivElement>(null);

  function show(problem: string) {
    // Drawn at once, so there is a message to move the focus to.
    flushSync(() => setError(problem));
    message.current?.focus();
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password"));
    if (password.length < 8 || password.length > 72) {
      return show("Le mot de passe doit avoir entre 8 et 72 caractères.");
    }
    if (password !== form.get("confirm")) {
      return show("Les deux mots de passe sont différents.");
    }
    // After "#", so only this page ever reads it.
    const token = new URLSearchParams(window.location.hash.slice(1)).get(
      "token",
    );
    if (!token) return show(BAD_LINK);
    setSending(true);
    setError("");
    try {
      await api("/auth/reset-password", {
        method: "POST",
        body: { token, password },
      });
      // Every open session has ended, also one in this browser.
      await refresh();
      flushSync(() => setDone(true));
      message.current?.focus();
    } catch (caught) {
      show(explain(caught));
    }
    setSending(false);
  }

  if (done) {
    return (
      <div ref={message} tabIndex={-1} role="status" className="grid gap-3">
        <p>
          Votre mot de passe est changé. Pour votre sécurité, vous êtes
          déconnecté partout.
        </p>
        <p>
          <Link href="/login" className={link}>
            Se connecter
          </Link>
        </p>
      </div>
    );
  }
  return (
    <form onSubmit={save} noValidate className="grid gap-4">
      {error && (
        <div ref={message} tabIndex={-1} role="alert" className={badNotice}>
          {error}{" "}
          {error === BAD_LINK && (
            <Link href="/forgot-password" className="font-semibold underline">
              Demander un lien
            </Link>
          )}
        </div>
      )}
      <label className="grid gap-1">
        <span className="font-semibold">Nouveau mot de passe</span>
        <input
          name="password"
          type="password"
          required
          autoComplete="new-password"
          aria-describedby="password-help"
          className={field}
        />
        <span id="password-help" className={`text-sm ${muted}`}>
          8 caractères au moins.
        </span>
      </label>
      <label className="grid gap-1">
        <span className="font-semibold">Encore une fois</span>
        <input
          name="confirm"
          type="password"
          required
          autoComplete="new-password"
          className={field}
        />
      </label>
      <button
        aria-disabled={sending}
        className={`${primaryButton} justify-self-start`}
      >
        {sending ? "Enregistrement…" : "Enregistrer"}
      </button>
    </form>
  );
}
