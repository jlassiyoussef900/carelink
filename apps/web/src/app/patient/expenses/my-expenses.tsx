"use client";

import { useState } from "react";
import { flushSync } from "react-dom";
import { LoadProblem } from "@/components/load-problem";
import { api, API_URL } from "@/lib/api";
import {
  badNotice,
  card,
  cardTitle,
  field,
  goodNotice,
  link,
  muted,
  secondaryButton,
  title,
} from "@/lib/doctor-theme";
import type { Expense, Expenses, ReimbursementStatus } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { today } from "@/app/doctor/calendar/dates";
import { dayText } from "../documents/labels";
import { CNAM_DAYS, cnamDeadline } from "./cnam";
import { ExpenseForm, explain } from "./expense-form";
import { categoryText, moneyText, statusStyle, statusText } from "./labels";

const focusList = () => document.getElementById("list-title")?.focus();

export function MyExpenses() {
  const [year, setYear] = useState<number>();
  const loaded = useApi<Expenses>(
    year === undefined ? "/expenses" : `/expenses?year=${year}`,
  );
  const [filter, setFilter] = useState<ReimbursementStatus | "">("");
  const [notice, setNotice] = useState("");
  const [editing, setEditing] = useState<string>();

  if (loaded.failed) return <LoadProblem onRetry={loaded.reload} />;
  const data = loaded.data;
  if (!data) {
    return (
      <p role="status" className="mt-6">
        Chargement…
      </p>
    );
  }
  const shown = data.items.filter((e) => !filter || e.status === filter);

  /** The totals come from the API: load the year of the expense again. */
  function saved(expense: Expense, message: string) {
    setNotice(message);
    setEditing(undefined);
    setFilter("");
    const itsYear = Number(expense.spentOn.slice(0, 4));
    if (itsYear === data!.year) loaded.reload();
    else setYear(itsYear);
  }

  return (
    <>
      <section aria-labelledby="totals-title" className={`${card} mt-6`}>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="totals-title" className={cardTitle}>
            Année {data.year}
          </h2>
          <label className="grid min-w-0 gap-1 font-semibold">
            Année affichée
            <select
              value={data.year}
              onChange={(event) => {
                setNotice("");
                setEditing(undefined);
                setYear(Number(event.target.value));
              }}
              className={`${field} font-normal`}
            >
              {data.years.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </label>
        </div>
        <dl className="mt-4 grid grid-cols-1 gap-4 min-[400px]:grid-cols-2">
          <Total label="Payé" amount={data.totals.paid} />
          <Total label="Remboursé" amount={data.totals.reimbursed} />
          <Total label="Reste à votre charge" amount={data.totals.left} />
          <Total
            label="Dépenses envoyées, sans réponse"
            amount={data.totals.waiting}
          />
        </dl>
      </section>

      <p role="status" className={notice ? `mt-6 ${goodNotice}` : undefined}>
        {notice}
      </p>

      <section aria-labelledby="add-title" className={`${card} mt-6`}>
        <h2 id="add-title" className={cardTitle}>
          Ajouter une dépense
        </h2>
        <ExpenseForm
          people={data.children}
          documents={data.documents}
          onSaved={(expense) =>
            saved(expense, `Dépense de ${moneyText(expense.amount)} ajoutée.`)
          }
        />
      </section>

      <section aria-labelledby="list-title" className="mt-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          {/* tabIndex -1: the focus comes here after a change. */}
          <h2 id="list-title" tabIndex={-1} className={cardTitle}>
            Dépenses de {data.year} ({data.items.length})
          </h2>
          {data.items.length > 0 && (
            <label className="grid min-w-0 gap-1 font-semibold">
              Afficher
              <select
                value={filter}
                onChange={(event) =>
                  setFilter(event.target.value as ReimbursementStatus | "")
                }
                className={`${field} w-full min-w-0 font-normal`}
              >
                <option value="">Toutes</option>
                {Object.entries(statusText).map(([value, text]) => (
                  <option key={value} value={value}>
                    {text}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
        {data.items.length === 0 ? (
          <p className={`mt-3 ${card}`}>
            Aucune dépense en {data.year}. Ajoutez la première ci-dessus.
          </p>
        ) : shown.length === 0 ? (
          <p className={`mt-3 ${muted}`}>Aucune dépense avec ce statut.</p>
        ) : (
          <ul className="mt-3 grid gap-4">
            {shown.map((expense) => (
              <li key={expense.id}>
                {editing === expense.id ? (
                  <section
                    aria-labelledby={`edit-${expense.id}`}
                    className={card}
                  >
                    <h3
                      id={`edit-${expense.id}`}
                      tabIndex={-1}
                      className={`${title} text-lg`}
                    >
                      Modifier la dépense du {dayText(expense.spentOn)}
                    </h3>
                    <ExpenseForm
                      expense={expense}
                      people={data.children}
                      documents={data.documents}
                      onSaved={(changed) => {
                        saved(changed, "Dépense modifiée.");
                        focusList();
                      }}
                      onCancel={() => {
                        flushSync(() => setEditing(undefined));
                        document
                          .getElementById(`change-${expense.id}`)
                          ?.focus();
                      }}
                    />
                  </section>
                ) : (
                  <ExpenseCard
                    expense={expense}
                    people={data.children}
                    onEdit={() => {
                      flushSync(() => {
                        setNotice("");
                        setEditing(expense.id);
                      });
                      document.getElementById(`edit-${expense.id}`)?.focus();
                    }}
                    onRemoved={() => {
                      setNotice("Dépense supprimée.");
                      focusList();
                      loaded.reload();
                    }}
                  />
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

function Total({ label, amount }: { label: string; amount: number }) {
  return (
    <div>
      <dt className={muted}>{label}</dt>
      <dd className={`${title} text-2xl`}>{moneyText(amount)}</dd>
    </div>
  );
}

function ExpenseCard({
  expense,
  people,
  onEdit,
  onRemoved,
}: {
  expense: Expense;
  people: Expenses["children"];
  onEdit: () => void;
  onRemoved: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const child =
    expense.childId &&
    (people.find((p) => p.id === expense.childId)?.firstName ?? "un proche");
  const name = `${categoryText[expense.category]} du ${dayText(expense.spentOn)}`;

  async function remove() {
    if (busy) return;
    if (
      !window.confirm(
        `Supprimer la dépense « ${name} », ${moneyText(expense.amount)} ?`,
      )
    )
      return;
    setBusy(true);
    setError("");
    try {
      await api(`/expenses/${expense.id}`, { method: "DELETE" });
      onRemoved();
    } catch (caught) {
      setError(explain(caught, "La dépense n’a pas été supprimée"));
      setBusy(false);
    }
  }

  const steps = [
    expense.sentOn && `Envoyé le ${dayText(expense.sentOn)}`,
    expense.reimbursedOn &&
      `${moneyText(expense.reimbursed!)} reçus le ${dayText(expense.reimbursedOn)}`,
  ].filter(Boolean);

  return (
    <article className={card} aria-labelledby={`expense-${expense.id}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1 basis-56">
          <h3
            id={`expense-${expense.id}`}
            className="text-lg font-semibold break-words"
          >
            {categoryText[expense.category]}
            {child && `, pour ${child}`}
          </h3>
          <p className={`break-words ${muted}`}>
            {dayText(expense.spentOn)}
            {expense.payee && ` · ${expense.payee}`}
          </p>
        </div>
        <p className={`${title} text-xl`}>{moneyText(expense.amount)}</p>
      </div>
      <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1">
        <span
          className={`rounded-full px-3 py-1 text-sm font-semibold ${statusStyle[expense.status]}`}
        >
          {statusText[expense.status]}
        </span>
        <span className={`text-sm ${muted}`}>{steps.join(" · ")}</span>
      </p>
      {expense.status === "to_send" && (() => {
        const deadline = cnamDeadline(expense.spentOn);
        return (
          <p className={`mt-2 text-sm ${muted}`}>
            {deadline < today()
              ? `Le délai de ${CNAM_DAYS} jours est passé depuis le ${dayText(deadline)}`
              : `À envoyer à la CNAM au plus tard le ${dayText(deadline)}`}
          </p>
        );
      })()}
      {expense.status === "to_send" && (() => {
        const deadline = cnamDeadline(expense.spentOn);
        return (
          <p className={`mt-2 text-sm ${muted}`}>
            {deadline < today()
              ? `Le délai de ${CNAM_DAYS} jours est passé depuis le ${dayText(deadline)}`
              : `À envoyer à la CNAM au plus tard le ${dayText(deadline)}`}
          </p>
        );
      })()}
      {error && (
        <p role="alert" className={`mt-3 ${badNotice}`}>
          {error}
        </p>
      )}
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          type="button"
          id={`change-${expense.id}`}
          onClick={onEdit}
          className={secondaryButton}
        >
          Modifier<span className="sr-only"> : {name}</span>
        </button>
        <button
          type="button"
          aria-disabled={busy}
          onClick={() => void remove()}
          className="min-h-11 rounded-xl px-3 font-semibold text-red-800 underline underline-offset-4 hover:bg-red-50 aria-disabled:opacity-60"
        >
          Supprimer<span className="sr-only"> : {name}</span>
        </button>
        {expense.document && (
          <a
            href={`${API_URL}/documents/${expense.document.id}/file`}
            target="_blank"
            rel="noopener noreferrer"
            className={`${link} inline-flex min-h-11 min-w-0 items-center break-words`}
          >
            {expense.document.title}
            <span className="sr-only"> (nouvel onglet)</span>
          </a>
        )}
      </div>
    </article>
  );
}
