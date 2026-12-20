import type { DocumentCategory } from "@/lib/types";

export const categoryText: Record<DocumentCategory, string> = {
  prescription: "Ordonnance",
  lab_result: "Analyse",
  imaging: "Imagerie",
  report: "Compte rendu",
  vaccination: "Vaccination",
  invoice: "Facture",
  other: "Autre",
};

const dateFormat = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "UTC",
  day: "numeric",
  month: "long",
  year: "numeric",
});
/** A day stored as midnight UTC. */
export const dayText = (iso: string) => dateFormat.format(new Date(iso));

export const sizeText = (bytes: number) =>
  bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} Ko`
    : `${(bytes / 1024 / 1024).toFixed(1).replace(".", ",")} Mo`;

export const kindText = (mimeType: string) =>
  mimeType === "application/pdf" ? "PDF" : "Photo";
