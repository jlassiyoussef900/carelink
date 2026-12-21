"use client";

import { useRef, useState, type FormEvent } from "react";
import { flushSync } from "react-dom";
import { api, ApiError } from "@/lib/api";
import {
  badNotice,
  field,
  muted,
  primaryButton,
  secondaryButton,
} from "@/lib/doctor-theme";
import type { Expense, Expenses, ReimbursementStatus } from "@/lib/types";
import { categoryText, readMoney, statusText } from "./labels";

const today = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Tunis" }).format(
    new Date(),
  );
const input = `${field} w-full min-w-0 font-normal`;
const label = "grid min-w-0 content-start gap-1 font-semibold";
const typed = (amount: number | null | undefined) =>
  amount == null ? "" : String(amount).replace(".", ",");

/** A message the patient can act on, for any failed call. */
export function explain(caught: unknown, what: string) {
  if (caught instanceof ApiError) {
    if (caught.status === 401)
      return "Votre session a expiré. Reconnectez-vous.";
    if ([400, 404, 409].includes(caught.status)) return caught.message;
  }
  return `${what} : le service ne répond pas. Réessayez.`;
}

/** Adds an expense, or changes `expense`. */
export function ExpenseForm({
  expense,
  people,
  documents,
  onSaved,
  onCancel,
}: {
  expense?: Expense;
  people: Expenses["children"];
  documents: Expenses["documents"];
  onSaved: (expense: Expense) => void;
  onCancel?: () => void;
}) {
  const [status, setStatus] = useState<ReimbursementStatus>(
    expense?.status ?? "to_send",
  );
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const errorBox = useRef<HTMLParagraphElement>(null);
  const formBox = useRef<HTMLFormElement>(null);

  /** Says what is wrong, and puts the keyboard where it can be fixed. */
  function fail(message: string, name?: string) {
    flushSync(() => setError(message));
    const wrong = name && formBox.current?.elements.namedItem(name);
    if (wrong instanceof HTMLElement) wrong.focus();
    else errorBox.current?.focus();
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form)) as Record<
      string,
      string
    >;
    const { spentOn, sentOn, reimbursedOn } = values;
    if (!spentOn) return fail("Indiquez la date de la dépense.", "spentOn");
    if (spentOn > today())
      return fail("La date de la dépense est dans le futur.", "spentOn");
    const amount = readMoney(values.amount);
    if (!amount || amount > 100_000)
      return fail(
        "Écrivez le montant payé en dinars, par exemple 45,500.",
        "amount",
      );
    if (status === "sent" && !sentOn)
      return fail("Indiquez la date d’envoi.", "sentOn");
    if (sentOn && (sentOn < spentOn || sentOn > today()))
      return fail(
        "La date d’envoi doit être entre la dépense et aujourd’hui.",
        "sentOn",
      );
    let refund: number | null = null;
    if (status === "reimbursed") {
      if (!reimbursedOn)
        return fail("Indiquez la date du remboursement.", "reimbursedOn");
      if (reimbursedOn < (sentOn || spentOn) || reimbursedOn > today())
        return fail(
          "La date du remboursement doit être après la dépense et l’envoi, et pas dans le futur.",
          "reimbursedOn",
        );
      refund = readMoney(values.refund);
      if (!refund || refund > amount)
        return fail(
          "Écrivez le montant reçu, au plus ce que vous avez payé.",
          "refund",
        );
    }
    setSaving(true);
    setError("");
    try {
      const saved = await api<Expense>(
        expense ? `/expenses/${expense.id}` : "/expenses",
        {
          method: expense ? "PUT" : "POST",
          body: {
            spentOn,
            category: values.category,
            payee: values.payee,
            amount,
            childId: values.childId || null,
            documentId: values.documentId || null,
            reimbursement: {
              status,
              ...(["sent", "refused", "reimbursed"].includes(status) && {
                sentOn: sentOn || null,
              }),
              ...(status === "reimbursed" && { reimbursedOn, amount: refund }),
            },
          },
        },
      );
      if (!expense) {
        form.reset();
        setStatus("to_send");
      }
      onSaved(saved);
    } catch (caught) {
      fail(explain(caught, "La dépense n’a pas été enregistrée"));
    } finally {
      setSaving(false);
    }
  }

  // A child who left "Ma famille" stays on the expense until it is changed.
  const gone =
    expense?.childId && !people.some((p) => p.id === expense.childId);
  // Invoices first, then the other documents.
  const sorted = [...documents].sort(
    (a, b) =>
      Number(b.category === "invoice") - Number(a.category === "invoice"),
  );

  return (
    <form
      ref={formBox}
      onSubmit={save}
      noValidate
      className="mt-4 grid min-w-0 gap-4"
    >
      {error && (
        <p ref={errorBox} tabIndex={-1} role="alert" className={badNotice}>
          {error}
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={label}>
          Date de la dépense
          <input
            type="date"
            name="spentOn"
            required
            max={today()}
            defaultValue={expense?.spentOn ?? today()}
            className={input}
          />
        </label>
        <label className={label}>
          Montant payé (DT)
          <input
            name="amount"
            required
            inputMode="decimal"
            maxLength={12}
            placeholder="ex. 45,500"
            defaultValue={typed(expense?.amount)}
            className={input}
          />
        </label>
        <label className={label}>
          Type
          <select
            name="category"
            defaultValue={expense?.category ?? "consultation"}
            className={input}
          >
            {Object.entries(categoryText).map(([value, text]) => (
              <option key={value} value={value}>
                {text}
              </option>
            ))}
          </select>
        </label>
        {(people.length > 0 || gone) && (
          <label className={label}>
            Pour qui ?
            <select
              name="childId"
              defaultValue={expense?.childId ?? ""}
              className={input}
            >
              <option value="">Moi</option>
              {people.map((person) => (
                <option key={person.id} value={person.id}>
                  {person.firstName}
                </option>
              ))}
              {gone && <option value={expense.childId!}>Un proche</option>}
            </select>
          </label>
        )}
        <label className={label}>
          Payé à (facultatif)
          <input
            name="payee"
            maxLength={120}
            placeholder="ex. Pharmacie Centrale"
            defaultValue={expense?.payee ?? ""}
            className={input}
          />
        </label>
        {sorted.length > 0 ? (
          <label className={label}>
            Facture (facultatif)
            <select
              name="documentId"
              defaultValue={expense?.document?.id ?? ""}
              className={input}
            >
              <option value="">Aucune</option>
              {sorted.map((document) => (
                <option key={document.id} value={document.id}>
                  {document.title}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <p className={`self-end text-sm ${muted}`}>
            Pour joindre une facture, ajoutez-la d’abord dans « Mes documents ».
          </p>
        )}
      </div>

      <fieldset className="min-w-0 rounded-2xl border border-[#DCEBE8] p-4">
        <legend className="px-1 font-semibold">Remboursement</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className={label}>
            Où en est la demande ?
            <select
              value={status}
              onChange={(event) =>
                setStatus(event.target.value as ReimbursementStatus)
              }
              className={input}
            >
              {Object.entries(statusText).map(([value, text]) => (
                <option key={value} value={value}>
                  {text}
                </option>
              ))}
            </select>
          </label>
          {["sent", "refused", "reimbursed"].includes(status) && (
            <label className={label}>
              {status === "sent" ? "Envoyé le" : "Envoyé le (facultatif)"}
              <input
                type="date"
                name="sentOn"
                max={today()}
                defaultValue={expense?.sentOn ?? ""}
                className={input}
              />
            </label>
          )}
          {status === "reimbursed" && (
            <>
              <label className={label}>
                Remboursé le
                <input
                  type="date"
                  name="reimbursedOn"
                  max={today()}
                  defaultValue={expense?.reimbursedOn ?? ""}
                  className={input}
                />
              </label>
              <label className={label}>
                Montant reçu (DT)
                <input
                  name="refund"
                  inputMode="decimal"
                  maxLength={12}
                  defaultValue={typed(expense?.reimbursed)}
                  className={input}
                />
              </label>
            </>
          )}
        </div>
      </fieldset>
      <div className="flex flex-wrap gap-3">
        <button type="submit" aria-disabled={saving} className={primaryButton}>
          {saving
            ? "Enregistrement…"
            : expense
              ? "Enregistrer"
              : "Ajouter la dépense"}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} className={secondaryButton}>
            Annuler
          </button>
        )}
      </div>
    </form>
  );
}
