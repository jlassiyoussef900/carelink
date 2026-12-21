"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { api, ApiError, apiFetch } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import {
  badNotice,
  card,
  cardTitle,
  link,
  muted,
  primaryButton,
  secondaryButton,
  waitNotice,
} from "@/lib/doctor-theme";
import type { CheckedMedicine, ReadMedicine } from "@/lib/types";
import { ReviewForm, type ReviewedMedicine } from "./review-form";
import { ScanResults } from "./scan-results";
import { shrinkPhoto } from "./shrink-photo";

type Step =
  | { name: "photo" }
  | { name: "review"; photoUrl: string; medicines: ReadMedicine[] }
  | { name: "results"; items: CheckedMedicine[] };

const steps = [
  ["photo", "Photo"],
  ["review", "Vérification"],
  ["results", "Disponibilité"],
] as const;

function explain(error: unknown): string {
  switch (error instanceof ApiError && error.status) {
    case 401:
      return "Votre session a expiré. Reconnectez-vous.";
    case 429:
      return "Trop de photos à la suite. Attendez une minute.";
    case 503:
      return "La lecture par l’IA ne marche pas pour le moment. Vous pouvez chercher vos médicaments par leur nom.";
    default:
      return "Le service ne répond pas. Réessayez dans un instant.";
  }
}

export function Scanner() {
  const { user, loading } = useAuth();
  const [step, setStep] = useState<Step>({ name: "photo" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const title = useRef<HTMLHeadingElement>(null);
  const firstStep = useRef(true);

  // Each step replaces the one before: start reading at its title.
  useEffect(() => {
    if (firstStep.current) firstStep.current = false;
    else title.current?.focus();
  }, [step]);

  const photoUrl = step.name === "review" ? step.photoUrl : undefined;
  useEffect(
    () => () => {
      if (photoUrl) URL.revokeObjectURL(photoUrl);
    },
    [photoUrl],
  );

  if (loading) {
    return (
      <p role="status" className="mt-8">
        Chargement…
      </p>
    );
  }
  if (!user) {
    return (
      <p className={`mt-6 ${waitNotice}`}>
        <Link href="/login?next=/medicines/scan" className={link}>
          Connectez-vous
        </Link>{" "}
        pour scanner une ordonnance. La recherche par nom marche sans compte.
      </p>
    );
  }

  async function scan(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file || busy) return;
    setBusy(true);
    setError(undefined);
    try {
      const photo = await shrinkPhoto(file).catch(() => undefined);
      if (!photo) {
        setError("Ce fichier ne s’ouvre pas. Choisissez une photo.");
        return;
      }
      const body = new FormData();
      body.append("photo", photo, "photo.jpg");
      const { medicines } = await apiFetch<{ medicines: ReadMedicine[] }>(
        "/prescriptions/scan",
        { method: "POST", body },
      );
      if (medicines.length === 0) {
        setError(
          "Aucun médicament lu. Reprenez la photo de plus près, bien à plat et sans ombre.",
        );
        return;
      }
      setStep({
        name: "review",
        photoUrl: URL.createObjectURL(photo),
        medicines,
      });
    } catch (caught) {
      setError(explain(caught));
    } finally {
      // So that the same photo can be chosen again.
      input.value = "";
      setBusy(false);
    }
  }

  async function check(medicines: ReviewedMedicine[]) {
    if (busy) return;
    setBusy(true);
    setError(undefined);
    try {
      const { items } = await api<{ items: CheckedMedicine[] }>(
        "/prescriptions/check",
        { method: "POST", body: { medicines } },
      );
      setStep({ name: "results", items });
    } catch (caught) {
      setError(explain(caught));
    } finally {
      setBusy(false);
    }
  }

  function restart() {
    setError(undefined);
    setStep({ name: "photo" });
  }

  return (
    <>
      <ol className="mt-6 flex flex-wrap gap-x-6 gap-y-2">
        {steps.map(([name, label], index) => (
          <li
            key={name}
            aria-current={step.name === name ? "step" : undefined}
            className="group inline-flex items-center gap-2.5 font-semibold"
          >
            <span
              aria-hidden="true"
              className="grid size-8 place-items-center rounded-full bg-[#D9EBDF] text-[#08513A] group-aria-[current=step]:bg-[#0B6E4F] group-aria-[current=step]:text-white"
            >
              {index + 1}
            </span>
            {label}
          </li>
        ))}
      </ol>

      {error && (
        <p role="alert" className={`mt-6 ${badNotice}`}>
          {error}
        </p>
      )}

      {step.name === "photo" && (
        <section aria-labelledby="step-title" className={`${card} mt-6`}>
          <h2
            id="step-title"
            ref={title}
            tabIndex={-1}
            className={cardTitle}
          >
            Prenez votre ordonnance en photo
          </h2>
          <p className={`mt-2 max-w-2xl text-lg ${muted}`}>
            Posez-la à plat, dans un endroit clair. Cachez le nom du patient : on
            n’en a pas besoin.
          </p>
          <p className={`mt-4 max-w-2xl ${waitNotice}`}>
            <strong>Projet universitaire : utilisez une fausse ordonnance.</strong>{" "}
            La photo est envoyée à Anthropic, la société qui fournit l’IA.
            CareLink ne la garde pas.
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            <PhotoButton
              id="camera"
              label="Prendre une photo"
              look={primaryButton}
              camera
              disabled={busy}
              onChange={scan}
            />
            <PhotoButton
              id="file"
              label="Choisir une image"
              look={secondaryButton}
              disabled={busy}
              onChange={scan}
            />
          </div>
          <p role="status" className="mt-4 font-semibold">
            {busy && "L’IA lit votre photo. Cela peut prendre 30 secondes…"}
          </p>
        </section>
      )}
      {step.name === "review" && (
        <ReviewForm
          titleRef={title}
          photoUrl={step.photoUrl}
          medicines={step.medicines}
          busy={busy}
          onConfirm={check}
          onRestart={restart}
        />
      )}
      {step.name === "results" && (
        <ScanResults titleRef={title} items={step.items} onRestart={restart} />
      )}
    </>
  );
}

/** A real file field, hidden but still reached with the keyboard. */
function PhotoButton({
  id,
  label,
  look,
  camera,
  disabled,
  onChange,
}: {
  id: string;
  label: string;
  look: string;
  camera?: boolean;
  disabled: boolean;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
}) {
  return (
    <div className="relative">
      <input
        id={id}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        capture={camera ? "environment" : undefined}
        disabled={disabled}
        onChange={onChange}
        className="peer sr-only"
      />
      <label
        htmlFor={id}
        className={`${look} cursor-pointer peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#08513A] peer-disabled:cursor-not-allowed peer-disabled:opacity-60`}
      >
        {label}
      </label>
    </div>
  );
}
