"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { LoadProblem } from "@/components/load-problem";
import { api, apiFetch, ApiError } from "@/lib/api";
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
  title,
} from "@/lib/doctor-theme";
import type { LabServiceItem, ManagedLab, OwnLab } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { dayText } from "../patient/documents/labels";

const MAX_BYTES = 5 * 1024 * 1024;
const today = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Tunis" }).format(
    new Date(),
  );

/** A message the lab can act on, for any failed call. */
function explain(caught: unknown, what: string) {
  if (caught instanceof ApiError) {
    if (caught.status === 401)
      return "Votre session a expiré. Reconnectez-vous.";
    if (caught.status === 413) return "Ce fichier fait plus de 5 Mo.";
    if (caught.status === 404)
      return "Ce patient ne vous autorise plus. Rechargez la page.";
    if ([400, 409].includes(caught.status) && /[éèàç’]/.test(caught.message)) {
      return caught.message;
    }
  }
  return `${what} : le service ne répond pas. Réessayez.`;
}

/** The labs of the account, then the one chosen. */
export function LabDesk() {
  const mine = useApi<{ labs: OwnLab[] }>("/labs/mine");
  const [chosen, setChosen] = useState<string>();

  if (mine.failed) return <LoadProblem onRetry={mine.reload} />;
  if (!mine.data)
    return (
      <p role="status" className="mt-6">
        Chargement…
      </p>
    );
  const labs = mine.data.labs;
  if (labs.length === 0) {
    return (
      <p className="mt-6 text-lg">
        Votre compte n’est rattaché à aucun laboratoire. Demandez à
        l’administrateur de CareLink de vous ajouter.
      </p>
    );
  }
  const id = chosen ?? labs[0].id;
  return (
    <>
      {labs.length > 1 && (
        <label className="mt-6 block font-semibold">
          Laboratoire
          <select
            value={id}
            onChange={(event) => setChosen(event.target.value)}
            className={`${field} mt-1 block w-full max-w-md font-normal`}
          >
            {labs.map((lab) => (
              <option key={lab.id} value={lab.id}>
                {lab.name}, {lab.city.name}
              </option>
            ))}
          </select>
        </label>
      )}
      <ManageLab key={id} id={id} />
    </>
  );
}

function ManageLab({ id }: { id: string }) {
  const managed = useApi<ManagedLab>(`/labs/${id}/manage`);
  const [notice, setNotice] = useState("");

  if (managed.failed) return <LoadProblem onRetry={managed.reload} />;
  const lab = managed.data;
  if (!lab)
    return (
      <p role="status" className="mt-6">
        Chargement…
      </p>
    );

  return (
    <>
      <section className={`${card} mt-6`}>
        <h2 className={`${title} text-2xl`}>{lab.name}</h2>
        <p className={`mt-1 ${muted}`}>
          {lab.address}, {lab.city.name}
        </p>
        <p className="mt-2">
          <Link href={`/labs#lab-${lab.id}`} className={link}>
            Voir la page publique
          </Link>
        </p>
      </section>
      <p role="status" className="sr-only">
        {notice}
      </p>
      <div className="mt-6 grid items-start gap-6 lg:grid-cols-2">
        <div className="grid gap-6">
          <SendResult
            lab={lab}
            onSent={(sent, message) => {
              managed.setData({ ...lab, sent: [sent, ...lab.sent] });
              setNotice(message);
            }}
            onGone={managed.reload}
          />
          <SentList sent={lab.sent} />
        </div>
        <ServicesEditor
          labId={lab.id}
          services={lab.services}
          onSaved={(services) => {
            managed.setData({ ...lab, services });
            setNotice("Analyses enregistrées.");
          }}
        />
      </div>
    </>
  );
}

function SendResult({
  lab,
  onSent,
  onGone,
}: {
  lab: ManagedLab;
  onSent: (sent: ManagedLab["sent"][number], message: string) => void;
  onGone: () => void;
}) {
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    const form = event.currentTarget;
    const body = new FormData(form);
    const patient = lab.patients.find((p) => p.id === body.get("patientId"));
    const file = body.get("file");
    setDone("");
    if (!patient) return setError("Choisissez un patient.");
    if (!String(body.get("title")).trim())
      return setError("Donnez un nom au résultat.");
    if (!(file instanceof File) || file.size === 0)
      return setError("Choisissez un fichier.");
    if (file.size > MAX_BYTES) return setError("Ce fichier fait plus de 5 Mo.");
    setSending(true);
    setError("");
    try {
      const sent = await apiFetch<Omit<ManagedLab["sent"][number], "patient">>(
        `/labs/${lab.id}/results`,
        { method: "POST", body },
      );
      form.reset();
      const who = `${patient.firstName} ${patient.lastName}`;
      onSent({ ...sent, patient }, `« ${sent.title} » est envoyé à ${who}.`);
      setDone(
        `« ${sent.title} » est dans les documents de ${who}, qui a été prévenu.`,
      );
    } catch (caught) {
      setError(explain(caught, "Le résultat n’a pas été envoyé"));
      if (caught instanceof ApiError && caught.status === 404) onGone();
    } finally {
      setSending(false);
    }
  }

  return (
    <section aria-labelledby="send-title" className={card}>
      <h2 id="send-title" className={cardTitle}>
        Envoyer un résultat
      </h2>
      <p className={`mt-1 ${muted}`}>
        Seulement aux patients qui vous ont autorisé. Le fichier va dans leurs
        documents ; vous ne pourrez plus l’ouvrir.
      </p>
      {lab.patients.length === 0 ? (
        <p className="mt-4">
          Aucun patient ne vous a encore autorisé. Un patient le fait depuis sa
          page « Mes documents ».
        </p>
      ) : (
        <form onSubmit={send} className="mt-4 grid gap-4">
          <label className="grid gap-1 font-semibold">
            Patient
            <select
              name="patientId"
              defaultValue=""
              className={`${field} w-full min-w-0 font-normal`}
            >
              <option value="">Choisissez un patient</option>
              {lab.patients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.lastName} {p.firstName}
                  {p.dateOfBirth && `, né(e) le ${dayText(p.dateOfBirth)}`}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1 font-semibold">
            Nom du résultat
            <input
              name="title"
              required
              maxLength={120}
              placeholder="Bilan sanguin"
              className={`${field} w-full min-w-0 font-normal`}
            />
          </label>
          <label className="grid gap-1 font-semibold">
            Date du prélèvement (facultatif)
            <input
              name="documentDate"
              type="date"
              max={today()}
              className={`${field} w-full min-w-0 font-normal`}
            />
          </label>
          <label className="grid gap-1 font-semibold">
            Fichier
            <input
              name="file"
              type="file"
              required
              accept="application/pdf,image/jpeg,image/png,image/webp"
              aria-describedby="file-hint"
              className={`${field} w-full min-w-0 font-normal`}
            />
            <span id="file-hint" className={`font-normal ${muted}`}>
              PDF ou photo, 5 Mo au plus.
            </span>
          </label>
          {error && (
            <p role="alert" className={badNotice}>
              {error}
            </p>
          )}
          <p role="status" className={done ? goodNotice : undefined}>
            {done}
          </p>
          <button
            type="submit"
            aria-disabled={sending}
            className={primaryButton}
          >
            {sending ? "Envoi…" : "Envoyer le résultat"}
          </button>
        </form>
      )}
    </section>
  );
}

function SentList({ sent }: { sent: ManagedLab["sent"] }) {
  return (
    <section aria-labelledby="sent-title" className={card}>
      <h2 id="sent-title" className={cardTitle}>
        Résultats envoyés
      </h2>
      {sent.length === 0 ? (
        <p className={`mt-3 ${muted}`}>Rien pour l’instant.</p>
      ) : (
        <ul className="mt-3 divide-y divide-[#E3E1D9]">
          {sent.map((item) => (
            <li key={item.id} className="py-2">
              <p className="font-semibold">{item.title}</p>
              <p className={`text-sm ${muted}`}>
                {item.patient.firstName} {item.patient.lastName} · envoyé le{" "}
                {dayText(item.createdAt.slice(0, 10))}
              </p>
            </li>
          ))}
        </ul>
      )}
      <p className={`mt-3 text-sm ${muted}`}>
        Un résultat supprimé par le patient n’apparaît plus ici ; son envoi
        reste dans le journal d’audit.
      </p>
    </section>
  );
}

type Row = { key: number; name: string; price: string; delayDays: string };
let nextKey = 0;
const toRow = (s: LabServiceItem): Row => ({
  key: nextKey++,
  name: s.name,
  price: s.price === null ? "" : String(s.price).replace(".", ","),
  delayDays: s.delayDays === null ? "" : String(s.delayDays),
});

function ServicesEditor({
  labId,
  services,
  onSaved,
}: {
  labId: string;
  services: LabServiceItem[];
  onSaved: (services: LabServiceItem[]) => void;
}) {
  const [rows, setRows] = useState<Row[]>(() => services.map(toRow));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");

  const change = (key: number, changes: Partial<Row>) =>
    setRows(rows.map((r) => (r.key === key ? { ...r, ...changes } : r)));

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setDone("");
    const filled = rows.filter((r) => r.name.trim());
    const list = [];
    for (const r of filled) {
      const price = r.price.trim() ? Number(r.price.replace(",", ".")) : null;
      const delayDays = r.delayDays.trim() ? Number(r.delayDays) : null;
      if (price !== null && !(price >= 0 && price <= 10_000)) {
        return setError(
          `Le prix de « ${r.name.trim()} » n’est pas un nombre de dinars.`,
        );
      }
      if (
        delayDays !== null &&
        !(Number.isInteger(delayDays) && delayDays >= 0 && delayDays <= 60)
      ) {
        return setError(
          `Le délai de « ${r.name.trim()} » doit être de 0 à 60 jours.`,
        );
      }
      list.push({
        name: r.name.trim(),
        price: price === null ? null : Math.round(price * 1000) / 1000,
        delayDays,
      });
    }
    const names = list.map((s) => s.name.toLowerCase());
    if (new Set(names).size !== names.length)
      return setError("Deux analyses ont le même nom.");
    setSaving(true);
    setError("");
    try {
      const saved = await api<{ services: LabServiceItem[] }>(
        `/labs/${labId}/services`,
        { method: "PUT", body: { services: list } },
      );
      setRows(saved.services.map(toRow));
      onSaved(saved.services);
      setDone("Analyses enregistrées.");
    } catch (caught) {
      setError(explain(caught, "Les analyses n’ont pas été enregistrées"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <section aria-labelledby="services-title" className={card}>
      <h2 id="services-title" className={cardTitle}>
        Analyses proposées
      </h2>
      <p className={`mt-1 ${muted}`}>
        Elles sont visibles par tous sur la page des laboratoires. Prix et délai
        sont facultatifs.
      </p>
      <form onSubmit={save} className="mt-4 grid gap-4">
        {rows.length === 0 && <p className={muted}>Aucune analyse.</p>}
        {rows.map((row, index) => (
          <fieldset
            key={row.key}
            className="grid gap-3 rounded-2xl border border-[#E3E1D9] p-3 sm:grid-cols-[2fr_1fr_1fr_auto] sm:items-end"
          >
            <legend className="sr-only">Analyse {index + 1}</legend>
            <label className="grid gap-1 text-sm font-semibold">
              Nom
              <input
                value={row.name}
                onChange={(e) => change(row.key, { name: e.target.value })}
                maxLength={120}
                className={`${field} font-normal`}
              />
            </label>
            <label className="grid gap-1 text-sm font-semibold">
              Prix (DT)
              <input
                value={row.price}
                onChange={(e) => change(row.key, { price: e.target.value })}
                inputMode="decimal"
                maxLength={10}
                className={`${field} w-full min-w-0 font-normal`}
              />
            </label>
            <label className="grid gap-1 text-sm font-semibold">
              Délai (jours)
              <input
                value={row.delayDays}
                onChange={(e) => change(row.key, { delayDays: e.target.value })}
                inputMode="numeric"
                maxLength={2}
                className={`${field} w-full min-w-0 font-normal`}
              />
            </label>
            <button
              type="button"
              onClick={() => setRows(rows.filter((r) => r.key !== row.key))}
              className="min-h-11 rounded-xl px-3 font-semibold text-red-800 underline underline-offset-4 hover:bg-red-50"
            >
              Retirer<span className="sr-only"> l’analyse {index + 1}</span>
            </button>
          </fieldset>
        ))}
        <button
          type="button"
          disabled={rows.length >= 40}
          onClick={() =>
            setRows([
              ...rows,
              { key: nextKey++, name: "", price: "", delayDays: "" },
            ])
          }
          className={secondaryButton}
        >
          Ajouter une analyse
        </button>
        {error && (
          <p role="alert" className={badNotice}>
            {error}
          </p>
        )}
        <p role="status" className={done ? goodNotice : undefined}>
          {done}
        </p>
        <button type="submit" aria-disabled={saving} className={primaryButton}>
          {saving ? "Enregistrement…" : "Enregistrer les analyses"}
        </button>
      </form>
    </section>
  );
}
