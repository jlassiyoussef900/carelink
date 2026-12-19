"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  badNotice,
  field,
  muted,
  primaryButton,
  secondaryButton,
} from "@/lib/doctor-theme";
import type {
  AllergySeverity,
  EntryBody,
  EntryKind,
  MedicalEntry,
} from "@/lib/types";
import {
  addableKinds,
  explain,
  formatMoment,
  kindLabel,
  severityLabel,
} from "./entry-text";

/** Today in Tunis, YYYY-MM-DD: the latest date an event can have. */
function today(): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Tunis",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const get = (type: string) => parts.find((part) => part.type === type)?.value;
  return `${get("year")}-${get("month")}-${get("day")}`;
}

const titleLabel: Record<EntryKind, string> = {
  condition: "Maladie ou problème de santé",
  allergy: "Ce qui provoque l’allergie",
  vaccination: "Vaccin",
  consultation: "Motif de la consultation",
};
const dateLabel: Record<EntryKind, string> = {
  condition: "Depuis le",
  allergy: "Constatée le",
  vaccination: "Fait le",
  consultation: "",
};

/** Optional text: left out of the body when empty. */
const optional = (value: string) => value.trim() || undefined;

/**
 * Adds or corrects an entry. A correction keeps its kind; a consultation
 * summary belongs to one appointment.
 */
export function EntryForm({
  heading,
  initial,
  appointment,
  onSubmit,
  onCancel,
}: {
  heading: string;
  /** The entry being corrected. */
  initial?: MedicalEntry;
  /** For a consultation summary: the appointment it follows. */
  appointment?: { id: string; startsAt: string };
  onSubmit: (body: EntryBody) => Promise<void>;
  onCancel: () => void;
}) {
  const id = useId();
  const fixedKind: EntryKind | undefined =
    initial?.kind ?? (appointment ? "consultation" : undefined);
  // YYYY-MM-DD in Tunis: the follow-up can't be before it.
  const consultationDay =
    initial?.occurredOn ??
    (appointment &&
      new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Tunis" }).format(
        new Date(appointment.startsAt),
      ));
  const [kind, setKind] = useState<EntryKind>(fixedKind ?? "condition");
  const [title, setTitle] = useState(initial?.title ?? "");
  const [occurredOn, setOccurredOn] = useState(initial?.occurredOn ?? "");
  const [endedOn, setEndedOn] = useState(initial?.endedOn ?? "");
  const [reaction, setReaction] = useState(initial?.reaction ?? "");
  const [severity, setSeverity] = useState<AllergySeverity | "">(
    initial?.severity ?? "",
  );
  const [dose, setDose] = useState(initial?.dose ?? "");
  const [details, setDetails] = useState(initial?.details ?? "");
  const [followUpOn, setFollowUpOn] = useState(initial?.followUpOn ?? "");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string>();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const appointmentId = appointment?.id ?? initial?.appointmentId ?? undefined;
  const max = today();

  useEffect(() => headingRef.current?.focus(), []);

  function body(): EntryBody | undefined {
    const text = { title: title.trim(), details: optional(details) };
    switch (kind) {
      case "condition":
        return {
          kind,
          ...text,
          occurredOn,
          endedOn: optional(endedOn),
        };
      case "allergy":
        return {
          kind,
          ...text,
          occurredOn,
          reaction: optional(reaction),
          severity: severity || undefined,
        };
      case "vaccination":
        return { kind, ...text, occurredOn, dose: optional(dose) };
      case "consultation":
        if (!appointmentId) return undefined;
        return {
          kind,
          appointmentId,
          title: text.title,
          details: details.trim(),
          followUpOn: optional(followUpOn),
        };
    }
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const entry = body();
    if (!entry || sending) return;
    setSending(true);
    setError(undefined);
    try {
      await onSubmit(entry);
    } catch (caught) {
      setError(explain(caught));
      setSending(false);
    }
  }

  const fieldId = (name: string) => `${id}-${name}`;
  const errorId = `${id}-error`;
  const describedBy = error ? errorId : undefined;

  return (
    <form
      onSubmit={submit}
      aria-labelledby={`${id}-heading`}
      className="mt-4 grid gap-4 rounded-2xl border border-[#6F918B] bg-[#F4FAF8] p-4"
    >
      <h3
        id={`${id}-heading`}
        ref={headingRef}
        tabIndex={-1}
        className="text-lg font-bold"
      >
        {heading}
      </h3>
      {appointment && (
        <p className={muted}>
          Consultation du {formatMoment(appointment.startsAt)}. Le patient lira
          ce compte rendu dans son dossier.
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className={badNotice}>
          {error}
        </p>
      )}

      {!fixedKind && (
        <fieldset>
          <legend className="font-semibold">Type</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {addableKinds.map((option) => (
              <label
                key={option}
                className="flex min-h-11 items-center gap-2 rounded-xl border border-[#6F918B] bg-white px-3 has-checked:border-[#0F766E] has-checked:bg-[#D8EFEA]"
              >
                <input
                  type="radio"
                  name={`${id}-kind`}
                  value={option}
                  checked={kind === option}
                  onChange={() => setKind(option)}
                  className="size-4 accent-[#0F766E]"
                />
                {kindLabel[option]}
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <Field id={fieldId("title")} label={titleLabel[kind]}>
        <input
          id={fieldId("title")}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          required
          maxLength={200}
          aria-describedby={describedBy}
          className={field}
        />
      </Field>

      {kind !== "consultation" && (
        <Field id={fieldId("date")} label={dateLabel[kind]}>
          <input
            id={fieldId("date")}
            type="date"
            value={occurredOn}
            onChange={(event) => setOccurredOn(event.target.value)}
            required
            max={max}
            aria-describedby={describedBy}
            className={field}
          />
        </Field>
      )}
      {kind === "condition" && (
        <Field id={fieldId("ended")} label="Terminée le (si c’est fini)">
          <input
            id={fieldId("ended")}
            type="date"
            value={endedOn}
            onChange={(event) => setEndedOn(event.target.value)}
            min={occurredOn || undefined}
            max={max}
            className={field}
          />
        </Field>
      )}
      {kind === "allergy" && (
        <>
          <Field id={fieldId("reaction")} label="Réaction (facultatif)">
            <input
              id={fieldId("reaction")}
              value={reaction}
              onChange={(event) => setReaction(event.target.value)}
              maxLength={500}
              className={field}
            />
          </Field>
          <Field id={fieldId("severity")} label="Gravité (facultatif)">
            <select
              id={fieldId("severity")}
              value={severity}
              onChange={(event) =>
                setSeverity(event.target.value as AllergySeverity | "")
              }
              className={field}
            >
              <option value="">Non précisée</option>
              {(["mild", "moderate", "severe"] as const).map((value) => (
                <option key={value} value={value}>
                  {severityLabel[value]}
                </option>
              ))}
            </select>
          </Field>
        </>
      )}
      {kind === "vaccination" && (
        <Field
          id={fieldId("dose")}
          label="Dose (facultatif, par ex. « 2e dose »)"
        >
          <input
            id={fieldId("dose")}
            value={dose}
            onChange={(event) => setDose(event.target.value)}
            maxLength={100}
            className={field}
          />
        </Field>
      )}

      <Field
        id={fieldId("details")}
        label={
          kind === "consultation"
            ? "Compte rendu (diagnostic, conseils)"
            : "Précisions (facultatif)"
        }
      >
        <textarea
          id={fieldId("details")}
          value={details}
          onChange={(event) => setDetails(event.target.value)}
          required={kind === "consultation"}
          maxLength={kind === "consultation" ? 4000 : 2000}
          rows={kind === "consultation" ? 6 : 3}
          className={field}
        />
      </Field>
      {kind === "consultation" && (
        <Field id={fieldId("follow-up")} label="À revoir le (facultatif)">
          <input
            id={fieldId("follow-up")}
            type="date"
            value={followUpOn}
            min={consultationDay}
            onChange={(event) => setFollowUpOn(event.target.value)}
            className={field}
          />
        </Field>
      )}

      <div className="flex flex-wrap gap-2">
        <button type="submit" aria-disabled={sending} className={primaryButton}>
          {sending ? "Enregistrement…" : "Enregistrer"}
        </button>
        <button type="button" onClick={onCancel} className={secondaryButton}>
          Annuler
        </button>
      </div>
    </form>
  );
}

function Field({
  id,
  label,
  children,
}: {
  id: string;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="font-semibold">
        {label}
      </label>
      {children}
    </div>
  );
}
