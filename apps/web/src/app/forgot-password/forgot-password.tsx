"use client";

import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import { flushSync } from "react-dom";
import { api, ApiError } from "@/lib/api";
import { badNotice, field, link, primaryButton } from "@/lib/doctor-theme";

function explain(error: unknown): string {
  const status = error instanceof ApiError ? error.status : 0;
  if (status === 400) return "Écrivez une adresse e-mail valide.";
  if (status === 429)
    return "Trop de demandes. Attendez une minute, puis réessayez.";
  return "Le service ne répond pas. Réessayez dans un instant.";
}

export function ForgotPassword() {
  const [sentTo, setSentTo] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const message = useRef<HTMLDivElement>(null);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    const email = String(new FormData(event.currentTarget).get("email")).trim();
    setSending(true);
    setError("");
    let problem = "";
    try {
      await api("/auth/forgot-password", { method: "POST", body: { email } });
    } catch (caught) {
      problem = explain(caught);
    }
    // Drawn at once, so there is a message to move the focus to.
    flushSync(() => {
      setSending(false);
      setError(problem);
      if (!problem) setSentTo(email);
    });
    message.current?.focus();
  }

  if (sentTo) {
    return (
      <div ref={message} tabIndex={-1} role="status" className="grid gap-3">
        <p>
          Si un compte existe pour <strong>{sentTo}</strong>, un message avec un
          lien est envoyé. Le lien fonctionne une fois, pendant 30 minutes.
        </p>
        <p>
          Démonstration : aucun e-mail réel ne part.{" "}
          <Link href="/dev/outbox" className={link}>
            Voir les messages
          </Link>
        </p>
        <p>
          <Link href="/login" className={link}>
            Revenir à la connexion
          </Link>
        </p>
      </div>
    );
  }
  return (
    <form onSubmit={send} noValidate className="grid gap-4">
      <p>Écrivez l’e-mail de votre compte : vous recevrez un lien.</p>
      {error && (
        <div ref={message} tabIndex={-1} role="alert" className={badNotice}>
          {error}
        </div>
      )}
      <label className="grid gap-1">
        <span className="font-semibold">E-mail</span>
        <input
          name="email"
          type="email"
          required
          maxLength={254}
          autoComplete="email"
          className={field}
        />
      </label>
      <button
        aria-disabled={sending}
        className={`${primaryButton} justify-self-start`}
      >
        {sending ? "Envoi…" : "Envoyer le lien"}
      </button>
    </form>
  );
}
