"use client";

import { useRef, useState } from "react";
import { Photo } from "@/components/photo";
import { api, ApiError, apiFetch } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import {
  badNotice,
  dangerButton,
  goodNotice,
  muted,
  secondaryButton,
} from "@/lib/doctor-theme";
import { squarePhoto } from "@/lib/square-photo";
import type { AuthUser } from "@/lib/types";

const problem = (error: unknown) =>
  error instanceof ApiError && error.status === 401
    ? "Votre session a expiré. Reconnectez-vous."
    : "La photo n’a pas été enregistrée. Réessayez dans un instant.";

export function OwnPhoto({ user }: { user: AuthUser }) {
  const { refresh } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const choose = useRef<HTMLButtonElement>(null);

  async function change(work: () => Promise<string>) {
    if (busy) return;
    setBusy(true);
    setError("");
    setDone("");
    try {
      const message = await work();
      await refresh();
      setDone(message);
    } catch (caught) {
      setError(problem(caught));
    }
    setBusy(false);
  }

  async function upload(file: File) {
    const photo = await squarePhoto(file).catch(() => undefined);
    if (!photo) {
      setDone("");
      return setError("Ce fichier n’est pas une photo que l’on peut lire.");
    }
    await change(async () => {
      const body = new FormData();
      body.append("file", photo, "photo.jpg");
      await apiFetch("/account/photo", { method: "POST", body });
      return "Votre photo est enregistrée.";
    });
  }

  const remove = () =>
    change(async () => {
      await api("/account/photo", { method: "DELETE" });
      // This button goes away.
      choose.current?.focus();
      return "Votre photo est retirée.";
    });

  return (
    <div className="mt-5">
      <div className="flex flex-wrap items-center gap-4">
        <Photo
          person={user}
          path="/account/photo"
          className="size-22 rounded-[28px] text-3xl"
        />
        <div className="flex flex-wrap gap-2">
          <input
            ref={input}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            hidden
            onChange={(event) => {
              const file = event.target.files?.[0];
              // So the same file can be chosen again.
              event.target.value = "";
              if (file) void upload(file);
            }}
          />
          <button
            ref={choose}
            onClick={() => input.current?.click()}
            aria-disabled={busy}
            className={secondaryButton}
          >
            {busy
              ? "Enregistrement…"
              : user.photoId
                ? "Changer ma photo"
                : "Ajouter une photo"}
          </button>
          {user.photoId && (
            <button
              onClick={remove}
              aria-disabled={busy}
              className={dangerButton}
            >
              Retirer ma photo
            </button>
          )}
        </div>
      </div>
      <p className={`mt-3 text-sm ${muted}`}>
        {user.roles.includes("doctor")
          ? "Les patients voient votre photo dans la recherche et sur votre page."
          : "Vous seul voyez cette photo."}
      </p>
      {error && (
        <p role="alert" className={`mt-3 ${badNotice}`}>
          {error}
        </p>
      )}
      <p role="status" className={done && `mt-3 ${goodNotice}`}>
        {done}
      </p>
    </div>
  );
}
