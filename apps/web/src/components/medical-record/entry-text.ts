import { ApiError } from "@/lib/api";
import type { AllergySeverity, EntryKind, MedicalEntry } from "@/lib/types";

export const kindLabel: Record<EntryKind, string> = {
  condition: "Maladie",
  allergy: "Allergie",
  vaccination: "Vaccin",
  consultation: "Consultation",
};

/** The filters above the timeline. */
export const kindFilters: { kind?: EntryKind; label: string }[] = [
  { label: "Tout" },
  { kind: "condition", label: "Maladies" },
  { kind: "allergy", label: "Allergies" },
  { kind: "vaccination", label: "Vaccins" },
  { kind: "consultation", label: "Consultations" },
];

export const severityLabel: Record<AllergySeverity, string> = {
  mild: "Légère",
  moderate: "Modérée",
  severe: "Sévère",
};

/** Kinds a patient, or a doctor outside a summary, adds by hand. */
export const addableKinds = ["condition", "allergy", "vaccination"] as const;

const dayFormat = new Intl.DateTimeFormat("fr-FR", {
  // The dates have no time: read them as they are.
  timeZone: "UTC",
  day: "numeric",
  month: "long",
  year: "numeric",
});
export const formatDay = (day: string) =>
  dayFormat.format(new Date(`${day}T00:00:00Z`));

const dateTimeFormat = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "Africa/Tunis",
  weekday: "long",
  day: "numeric",
  month: "long",
  hour: "2-digit",
  minute: "2-digit",
});
export const formatMoment = (iso: string) =>
  dateTimeFormat.format(new Date(iso));

/** Who wrote it, seen by the patient or by a doctor. */
export function sourceText(
  entry: MedicalEntry,
  viewer: "patient" | "doctor",
): string {
  if (entry.source === "patient") {
    return viewer === "patient" ? "Saisi par vous" : "Saisi par le patient";
  }
  if (viewer === "doctor" && entry.canChange) return "Écrit par vous";
  return entry.author
    ? `Écrit par Dr ${entry.author.firstName} ${entry.author.lastName}`
    : "Écrit par un médecin";
}

export function explain(error: unknown): string {
  if (!(error instanceof ApiError)) {
    return "Le service ne répond pas. Réessayez dans un instant.";
  }
  switch (error.status) {
    case 401:
      return "Votre session a expiré. Reconnectez-vous.";
    case 404:
      return "Cette information n’est plus disponible. La page a été mise à jour.";
    case 0:
    case 500:
      return "Le service ne répond pas. Réessayez dans un instant.";
    default:
      // The API answers in French on these routes.
      return error.message;
  }
}
