"use client";

import { useRef, useState, type FormEvent } from "react";
import { flushSync } from "react-dom";
import { LoadProblem } from "@/components/load-problem";
import { api, apiFetch, ApiError, API_URL } from "@/lib/api";
import {
  badNotice,
  card,
  cardTitle,
  field,
  goodNotice,
  link,
  muted,
  primaryButton,
  secondaryButton,
  waitNotice,
} from "@/lib/doctor-theme";
import type {
  DocumentCategory,
  MyDocuments as Documents,
  PatientDocument,
} from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { categoryText, dayText, kindText, sizeText } from "./labels";

const MAX_BYTES = 5 * 1024 * 1024;
const today = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Tunis" }).format(
    new Date(),
  );

/** A message the patient can act on, for any failed call. */
function explain(caught: unknown, what: string) {
  if (caught instanceof ApiError) {
    if (caught.status === 401)
      return "Votre session a expiré. Reconnectez-vous.";
    if (caught.status === 413) return "Ce fichier fait plus de 5 Mo.";
    if (caught.status === 429) return "Trop d’essais : attendez une minute.";
    if (caught.status === 503) return caught.message;
    if ([400, 403].includes(caught.status) && /[éèàç’]/.test(caught.message)) {
      return caught.message;
    }
  }
  return `${what} : le service ne répond pas. Réessayez.`;
}

export function MyDocuments() {
  const loaded = useApi<Documents>("/documents");
  const [filter, setFilter] = useState<DocumentCategory | "">("");
  const [notice, setNotice] = useState("");

  if (loaded.failed) return <LoadProblem onRetry={loaded.reload} />;
  if (!loaded.data) {
    return (
      <p role="status" className="mt-6">
        Chargement…
      </p>
    );
  }
  const data = loaded.data;
  const replace = (document: PatientDocument, message: string) => {
    loaded.setData({
      ...data,
      documents: data.documents.map((d) =>
        d.id === document.id ? document : d,
      ),
    });
    setNotice(message);
  };
  const shown = data.documents.filter((d) => !filter || d.category === filter);

  return (
    <>
      <p role="status" className="sr-only">
        {notice}
      </p>
      <Upload
        onAdded={(document) => {
          loaded.setData({ ...data, documents: [document, ...data.documents] });
          setNotice(`« ${document.title} » est ajouté.`);
        }}
      />

      <section aria-labelledby="list-title" className="mt-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          {/* tabIndex -1: the focus comes here after a deletion. */}
          <h2 id="list-title" tabIndex={-1} className={cardTitle}>
            Mes fichiers ({data.documents.length})
          </h2>
          {data.documents.length > 0 && (
            <label className="grid min-w-0 gap-1 font-semibold">
              Afficher
              <select
                value={filter}
                onChange={(event) =>
                  setFilter(event.target.value as DocumentCategory | "")
                }
                className={`${field} w-full min-w-0 font-normal`}
              >
                <option value="">Tous les documents</option>
                {Object.entries(categoryText).map(([value, text]) => (
                  <option key={value} value={value}>
                    {text}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
        {data.documents.length === 0 ? (
          <p className={`mt-3 ${card}`}>
            Aucun document pour l’instant. Ajoutez votre première ordonnance ou
            analyse ci-dessus.
          </p>
        ) : shown.length === 0 ? (
          <p className={`mt-3 ${muted}`}>
            Aucun document dans cette catégorie.
          </p>
        ) : (
          <ul className="mt-3 grid gap-4">
            {shown.map((document) => (
              <li key={document.id}>
                <DocumentCard
                  document={document}
                  doctors={data.doctors}
                  onChange={replace}
                  onRemoved={() => {
                    loaded.setData({
                      ...data,
                      documents: data.documents.filter(
                        (d) => d.id !== document.id,
                      ),
                    });
                    setNotice(`« ${document.title} » est supprimé.`);
                    window.document.getElementById("list-title")?.focus();
                  }}
                />
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

function Upload({ onAdded }: { onAdded: (document: PatientDocument) => void }) {
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const errorBox = useRef<HTMLParagraphElement>(null);

  function fail(message: string) {
    flushSync(() => setError(message));
    errorBox.current?.focus();
  }

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    const form = event.currentTarget;
    const body = new FormData(form);
    const file = body.get("file");
    if (!(file instanceof File) || file.size === 0) {
      return fail("Choisissez un fichier.");
    }
    if (file.size > MAX_BYTES) return fail("Ce fichier fait plus de 5 Mo.");
    if (!String(body.get("title")).trim()) {
      return fail("Donnez un nom au document.");
    }
    setSending(true);
    setError("");
    try {
      const document = await apiFetch<PatientDocument>("/documents", {
        method: "POST",
        body,
      });
      form.reset();
      onAdded(document);
    } catch (caught) {
      fail(explain(caught, "Le document n’a pas été ajouté"));
    } finally {
      setSending(false);
    }
  }

  return (
    <section aria-labelledby="upload-title" className={`${card} mt-6`}>
      <h2 id="upload-title" className={cardTitle}>
        Ajouter un document
      </h2>
      <form onSubmit={send} noValidate className="mt-4 grid min-w-0 gap-4">
        {error && (
          <p ref={errorBox} tabIndex={-1} role="alert" className={badNotice}>
            {error}
          </p>
        )}
        <label className="grid min-w-0 gap-1 font-semibold">
          Fichier (PDF ou photo, 5 Mo au plus)
          <input
            type="file"
            name="file"
            required
            accept="application/pdf,image/jpeg,image/png,image/webp"
            className={`${field} w-full min-w-0 font-normal`}
          />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="grid min-w-0 gap-1 font-semibold">
            Nom du document
            <input
              name="title"
              required
              maxLength={120}
              placeholder="ex. Analyse de sang"
              className={`${field} w-full min-w-0 font-normal`}
            />
          </label>
          <label className="grid min-w-0 gap-1 font-semibold">
            Catégorie
            <select
              name="category"
              defaultValue="prescription"
              className={`${field} w-full min-w-0 font-normal`}
            >
              {Object.entries(categoryText).map(([value, text]) => (
                <option key={value} value={value}>
                  {text}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label className="grid gap-1 font-semibold sm:max-w-xs">
          Date du document (facultatif)
          <input
            type="date"
            name="documentDate"
            max={today()}
            className={`${field} w-full min-w-0 font-normal`}
          />
        </label>
        <button type="submit" disabled={sending} className={primaryButton}>
          {sending ? "Envoi…" : "Ajouter"}
        </button>
      </form>
    </section>
  );
}

function DocumentCard({
  document,
  doctors,
  onChange,
  onRemoved,
}: {
  document: PatientDocument;
  doctors: Documents["doctors"];
  onChange: (document: PatientDocument, message: string) => void;
  onRemoved: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [shareWith, setShareWith] = useState("");
  const [text, setText] = useState(document.aiText ?? "");
  const notShared = doctors.filter(
    (doctor) => !document.shares.some((share) => share.doctor.id === doctor.id),
  );

  async function act(work: () => Promise<void>, what: string) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await work();
    } catch (caught) {
      setError(explain(caught, what));
    } finally {
      setBusy(false);
    }
  }

  const doctorName = (doctor: { firstName: string; lastName: string }) =>
    `Dr ${doctor.firstName} ${doctor.lastName}`;

  return (
    <article className={card} aria-labelledby={`doc-${document.id}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1 basis-56">
          <h3 id={`doc-${document.id}`} className="text-lg font-semibold">
            {document.title}
          </h3>
          <p className={muted}>
            {categoryText[document.category]}
            {document.documentDate &&
              ` · ${dayText(document.documentDate)}`} ·{" "}
            {kindText(document.mimeType)}, {sizeText(document.sizeBytes)}
          </p>
          {document.lab && (
            <p className={`mt-1 text-sm ${muted}`}>
              Envoyé par {document.lab.name}
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <a
            href={`${API_URL}/documents/${document.id}/file`}
            target="_blank"
            rel="noopener noreferrer"
            className={secondaryButton}
          >
            Ouvrir
            <span className="sr-only"> {document.title} (nouvel onglet)</span>
          </a>
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              if (
                !window.confirm(
                  `Supprimer « ${document.title} » ? Les médecins ne le verront plus.`,
                )
              )
                return;
              void act(async () => {
                await api(`/documents/${document.id}`, { method: "DELETE" });
                onRemoved();
              }, "Le document n’a pas été supprimé");
            }}
            className="min-h-11 rounded-xl px-3 font-semibold text-red-800 underline underline-offset-4 hover:bg-red-50 disabled:opacity-60"
          >
            Supprimer<span className="sr-only"> {document.title}</span>
          </button>
        </div>
      </div>

      {error && (
        <p role="alert" className={`mt-3 ${badNotice}`}>
          {error}
        </p>
      )}

      <div className="mt-4 border-t border-[#DCEBE8] pt-4">
        <h4 className="font-semibold">Partagé avec</h4>
        {document.shares.length === 0 ? (
          <p className={muted}>Personne : vous seul voyez ce document.</p>
        ) : (
          <ul className="mt-1 grid gap-1">
            {document.shares.map(({ doctor }) => (
              <li key={doctor.id} className="flex flex-wrap items-center gap-3">
                {doctorName(doctor)}
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    act(async () => {
                      const updated = await api<PatientDocument>(
                        `/documents/${document.id}/shares/${doctor.id}`,
                        { method: "DELETE" },
                      );
                      onChange(
                        updated,
                        `${doctorName(doctor)} ne voit plus « ${document.title} ».`,
                      );
                    }, "Le partage n’a pas été retiré")
                  }
                  className="min-h-11 rounded-xl px-2 font-semibold text-red-800 underline underline-offset-4 hover:bg-red-50 disabled:opacity-60"
                >
                  Retirer le partage
                  <span className="sr-only">
                    {" "}
                    de « {document.title} » avec {doctorName(doctor)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {notShared.length > 0 ? (
          <div className="mt-3 flex flex-wrap items-end gap-2">
            <label className="grid gap-1 text-sm font-semibold">
              Partager « {document.title} » avec
              <select
                value={shareWith}
                onChange={(event) => setShareWith(event.target.value)}
                className={`${field} w-full min-w-0 font-normal`}
              >
                <option value="">Choisissez un médecin</option>
                {notShared.map((doctor) => (
                  <option key={doctor.id} value={doctor.id}>
                    {doctorName(doctor)}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              disabled={busy || !shareWith}
              onClick={() =>
                act(async () => {
                  const doctor = notShared.find((d) => d.id === shareWith)!;
                  const updated = await api<PatientDocument>(
                    `/documents/${document.id}/shares/${shareWith}`,
                    { method: "PUT" },
                  );
                  setShareWith("");
                  onChange(
                    updated,
                    `${doctorName(doctor)} peut voir « ${document.title} ».`,
                  );
                }, "Le document n’a pas été partagé")
              }
              className={secondaryButton}
            >
              Partager
            </button>
          </div>
        ) : (
          doctors.length === 0 && (
            <p className={`mt-1 text-sm ${muted}`}>
              Vous pourrez le partager avec un médecin chez qui vous avez eu
              rendez-vous.
            </p>
          )
        )}
      </div>

      <div className="mt-4 border-t border-[#DCEBE8] pt-4">
        <h4 className="font-semibold">Texte du document</h4>
        {document.aiText === null ? (
          <>
            <p className={`mt-1 text-sm ${muted}`}>
              L’IA peut lire le texte pour vous. Le fichier est alors envoyé à
              un service d’IA (Anthropic). Elle ne fait que recopier : elle ne
              donne ni avis ni diagnostic.
            </p>
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                act(async () => {
                  const updated = await api<PatientDocument>(
                    `/documents/${document.id}/read-text`,
                    { method: "POST" },
                  );
                  setText(updated.aiText ?? "");
                  onChange(updated, "Le texte est lu. Vérifiez-le.");
                }, "Le texte n’a pas été lu")
              }
              className={`${secondaryButton} mt-2`}
            >
              {busy ? "Lecture…" : "Lire le texte avec l’IA"}
              <span className="sr-only"> de « {document.title} »</span>
            </button>
          </>
        ) : (
          <>
            <p
              className={`mt-2 text-sm ${document.textCheckedAt ? goodNotice : waitNotice}`}
            >
              {document.textCheckedAt
                ? "Lu par l’IA, vérifié par vous."
                : "Lu par l’IA : à vérifier. Corrigez ce qui est faux, puis validez."}
            </p>
            <label className="mt-2 grid gap-1 text-sm font-semibold">
              Texte de « {document.title} »
              <textarea
                value={text}
                onChange={(event) => setText(event.target.value)}
                maxLength={8000}
                rows={Math.min(12, Math.max(4, text.split("\n").length + 1))}
                className={`${field} font-mono text-sm font-normal`}
              />
            </label>
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  act(async () => {
                    const updated = await api<PatientDocument>(
                      `/documents/${document.id}`,
                      { method: "PATCH", body: { checkedText: text } },
                    );
                    setText(updated.aiText ?? "");
                    onChange(updated, "Texte vérifié.");
                  }, "Le texte n’a pas été enregistré")
                }
                className={primaryButton}
              >
                J’ai vérifié ce texte
              </button>
              <a
                href={`${API_URL}/documents/${document.id}/file`}
                target="_blank"
                rel="noopener noreferrer"
                className={`${link} inline-flex min-h-11 items-center`}
              >
                Comparer avec le fichier
                <span className="sr-only"> (nouvel onglet)</span>
              </a>
            </div>
          </>
        )}
      </div>
    </article>
  );
}
