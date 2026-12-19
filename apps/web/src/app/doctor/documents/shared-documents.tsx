"use client";

import { LoadProblem } from "@/components/load-problem";
import { API_URL } from "@/lib/api";
import {
  card,
  goodNotice,
  muted,
  secondaryButton,
  waitNotice,
} from "@/lib/doctor-theme";
import type { SharedDocument } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import {
  categoryText,
  dayText,
  kindText,
  sizeText,
} from "../../patient/documents/labels";

export function SharedDocuments() {
  const shared = useApi<SharedDocument[]>("/doctors/me/documents");

  if (shared.failed) return <LoadProblem onRetry={shared.reload} />;
  if (!shared.data) {
    return (
      <p role="status" className="mt-6">
        Chargement…
      </p>
    );
  }
  if (shared.data.length === 0) {
    return (
      <p className={`mt-6 ${card}`}>
        Aucun document partagé avec vous pour l’instant.
      </p>
    );
  }
  return (
    <ul className="mt-6 grid gap-4">
      {shared.data.map((document) => {
        const patient = `${document.patient.firstName} ${document.patient.lastName}`;
        return (
          <li key={document.id} className={card}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1 basis-56">
                <h2 className="text-lg font-semibold">{document.title}</h2>
                <p className={muted}>
                  {patient} · {categoryText[document.category]}
                  {document.documentDate &&
                    ` · ${dayText(document.documentDate)}`}{" "}
                  · {kindText(document.mimeType)},{" "}
                  {sizeText(document.sizeBytes)}
                </p>
              </div>
              <a
                href={`${API_URL}/doctors/me/documents/${document.id}/file`}
                target="_blank"
                rel="noopener noreferrer"
                className={secondaryButton}
              >
                Ouvrir
                <span className="sr-only">
                  {" "}
                  {document.title} de {patient} (nouvel onglet)
                </span>
              </a>
            </div>
            {document.aiText !== null && (
              <details className="mt-3">
                <summary className="min-h-11 cursor-pointer py-2 font-semibold">
                  Texte du document
                  <span className="sr-only"> « {document.title} »</span>
                </summary>
                <p
                  className={`mt-2 text-sm ${document.textCheckedAt ? goodNotice : waitNotice}`}
                >
                  {document.textCheckedAt
                    ? "Lu par l’IA, vérifié par le patient. Le fichier fait foi."
                    : "Lu par l’IA, pas encore vérifié par le patient. Le fichier fait foi."}
                </p>
                <pre className="mt-2 font-sans text-sm whitespace-pre-wrap">
                  {document.aiText}
                </pre>
              </details>
            )}
          </li>
        );
      })}
    </ul>
  );
}
