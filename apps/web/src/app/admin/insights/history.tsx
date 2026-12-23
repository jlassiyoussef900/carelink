"use client";

import { useCallback, useState, type FormEvent } from "react";
import { LoadProblem } from "@/components/load-problem";
import {
  badNotice,
  card,
  cardTitle,
  field,
  muted,
  primaryButton,
  secondaryButton,
} from "@/lib/doctor-theme";
import type { Role } from "@/lib/types";
import { useApi } from "@/lib/use-api";

type Row = {
  id: string;
  createdAt: string;
  action: string;
  /** Null: the system, or an account that no longer exists. */
  actor: { role: Role; name: string | null } | null;
};
type HistoryPage = {
  items: Row[];
  total: number;
  page: number;
  pageSize: number;
};

const types = {
  health: "Dossiers et documents",
  accounts: "Comptes et vérifications",
  family: "Accès familiaux",
  lists: "Spécialités et villes",
};

/** What follows the name: "Dr Amira … a ouvert un dossier médical". */
const actions: Record<string, string> = {
  "medical_record.read": "a ouvert un dossier médical",
  "medical_entry.created": "a ajouté une information à un dossier médical",
  "medical_entry.corrected": "a corrigé une information d’un dossier médical",
  "medical_entry.entered_in_error":
    "a retiré une information d’un dossier médical",
  "record_share.granted": "a partagé un dossier médical avec un médecin",
  "record_share.revoked": "a arrêté le partage d’un dossier médical",
  "document.opened": "a ouvert un document partagé",
  "doctor.verified": "a vérifié un médecin",
  "doctor.rejected": "a refusé ou retiré la vérification d’un médecin",
  "user.suspended": "a suspendu un compte",
  "user.reactivated": "a réactivé un compte",
  "secretary.created": "a créé un compte secrétaire",
  "pharmacy.created": "a ajouté une pharmacie",
  "pharmacist.created": "a créé un compte pharmacien",
  "lab.created": "a ajouté un laboratoire",
  "lab_user.created": "a créé un compte de laboratoire",
  "lab.result_sent": "a envoyé un résultat d’analyse à un patient",
  "lab.allowed": "a autorisé un laboratoire à lui envoyer ses résultats",
  "lab.withdrawn": "a retiré l’accord donné à un laboratoire",
  "clinic.created": "a ajouté une clinique",
  "clinic_user.created": "a créé un compte de clinique",
  "clinic.updated": "a changé la page de sa clinique",
  "clinic_department.created": "a ajouté un service à sa clinique",
  "clinic_department.updated": "a changé un service de sa clinique",
  "clinic_department.deleted": "a supprimé un service de sa clinique",
  "clinic_doctor.invited": "a invité un médecin dans sa clinique",
  "clinic_doctor.withdrawn": "a annulé l’invitation d’un médecin",
  "clinic_doctor.moved": "a changé le service d’un médecin",
  "clinic_doctor.removed": "a retiré un médecin de sa clinique",
  "clinic_doctor.accepted": "a rejoint une clinique",
  "clinic_doctor.refused": "a refusé l’invitation d’une clinique",
  "clinic_doctor.left": "a quitté une clinique",
  "account.deleted": "a supprimé son compte",
  "account.password_reset": "a remplacé un mot de passe oublié",
  "family_child.created": "a ajouté le profil d’un enfant",
  "family_child.deleted": "a supprimé le profil d’un enfant",
  "family_link.invited": "a invité un proche à l’aider",
  "family_link.accepted": "a accepté d’aider un proche",
  "family_link.changed": "a changé les accès d’un proche",
  "family_link.ended": "a mis fin à un accès familial",
  "specialty.created": "a ajouté une spécialité",
  "city.created": "a ajouté une ville",
};

function who(actor: Row["actor"]): string {
  if (!actor) return "Le système ou un compte supprimé";
  if (actor.name) return `${actor.role === "doctor" ? "Dr " : ""}${actor.name}`;
  return actor.role === "patient" ? "Un patient" : "Un utilisateur";
}

const moment = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "Africa/Tunis",
  dateStyle: "long",
  timeStyle: "short",
});

const noFilter = { type: "", from: "", to: "" };

export function History() {
  const [search, setSearch] = useState({ ...noFilter, page: 1 });
  // After a search or a new page, the focus goes to the result.
  const [moved, setMoved] = useState(false);
  const [error, setError] = useState("");
  const query = new URLSearchParams({
    ...search,
    page: String(search.page),
  }).toString();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const read = (name: string) => String(form.get(name) ?? "");
    const next = { type: read("type"), from: read("from"), to: read("to") };
    if (next.from && next.to && next.to < next.from) {
      setError("La fin est avant le début.");
      return;
    }
    setError("");
    setMoved(true);
    setSearch({ ...next, page: 1 });
  }

  return (
    <section aria-labelledby="history-title" className={card}>
      <h2 id="history-title" className={cardTitle}>
        Historique des actions sensibles
      </h2>
      <p className={`mt-1 ${muted}`}>
        Personne ne peut modifier cet historique. Les professionnels sont
        nommés, les patients jamais.
      </p>
      <form
        onSubmit={submit}
        noValidate
        className="mt-4 flex flex-wrap items-end gap-3"
      >
        <label className="grid gap-1">
          <span className="font-semibold">Type d’action</span>
          <select name="type" defaultValue="" className={field}>
            <option value="">Toutes</option>
            {Object.entries(types).map(([type, label]) => (
              <option key={type} value={type}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1">
          <span className="font-semibold">Du</span>
          <input name="from" type="date" className={field} />
        </label>
        <label className="grid gap-1">
          <span className="font-semibold">Au</span>
          <input
            name="to"
            type="date"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "history-error" : undefined}
            className={field}
          />
        </label>
        <button type="submit" className={primaryButton}>
          Filtrer
        </button>
      </form>
      {error && (
        <p id="history-error" role="alert" className={`mt-4 ${badNotice}`}>
          {error}
        </p>
      )}
      {/* A new list for each search and page, so the old one is never shown. */}
      <Rows
        key={query}
        query={query}
        moved={moved}
        goTo={(page) => {
          setMoved(true);
          setSearch({ ...search, page });
        }}
      />
    </section>
  );
}

function Rows({
  query,
  moved,
  goTo,
}: {
  query: string;
  moved: boolean;
  goTo: (page: number) => void;
}) {
  const { data, failed, reload } = useApi<HistoryPage>(
    `/admin/history?${query}`,
  );
  const focusResult = useCallback(
    (result: HTMLParagraphElement | null) => {
      if (moved) result?.focus();
    },
    [moved],
  );

  if (failed) return <LoadProblem onRetry={reload} />;
  if (!data)
    return (
      <p role="status" className="mt-4">
        Chargement…
      </p>
    );

  const { items, total, page } = data;
  const pages = Math.max(1, Math.ceil(total / data.pageSize));
  return (
    <>
      <p ref={focusResult} tabIndex={-1} className={`mt-4 ${muted}`}>
        {total === 0
          ? "Aucune action ne correspond."
          : `${total} action${total > 1 ? "s" : ""}${pages > 1 ? `, page ${page} sur ${pages}` : ""}`}
      </p>
      <ul className="mt-2 divide-y divide-[#DCEBE8]">
        {items.map((row) => (
          <li key={row.id} className="py-3">
            <p className="break-words">
              <span className="font-semibold">{who(row.actor)}</span>{" "}
              {actions[row.action] ?? `a fait une autre action (${row.action})`}
            </p>
            <p className={`text-sm ${muted}`}>
              <time dateTime={row.createdAt}>
                {moment.format(new Date(row.createdAt))}
              </time>
            </p>
          </li>
        ))}
      </ul>
      {pages > 1 && (
        <nav
          aria-label="Pages de l’historique"
          className="mt-4 flex flex-wrap gap-3"
        >
          <button
            onClick={() => goTo(page - 1)}
            disabled={page <= 1}
            className={secondaryButton}
          >
            Précédent
          </button>
          <button
            onClick={() => goTo(page + 1)}
            disabled={page >= pages}
            className={secondaryButton}
          >
            Suivant
          </button>
        </nav>
      )}
    </>
  );
}
