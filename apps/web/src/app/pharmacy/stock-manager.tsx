"use client";

import { useEffect, useState } from "react";
import { api, ApiError } from "@/lib/api";
import { badNotice, card, cardTitle, field, muted } from "@/lib/doctor-theme";
import type {
  Medicine,
  MedicineSearchResult,
  PharmacyStockRow,
  StockStatus,
} from "@/lib/types";

const choices: { status: StockStatus; text: string }[] = [
  { status: "available", text: "Disponible" },
  { status: "low", text: "Stock bas" },
  { status: "out_of_stock", text: "En rupture" },
];
const textOf = (status: StockStatus) =>
  choices.find((choice) => choice.status === status)!.text;
const nameOf = (medicine: PharmacyStockRow["medicine"]) =>
  `${medicine.name} ${medicine.dosage}`;

const dateFormat = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "Africa/Tunis",
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

const sortRows = (rows: PharmacyStockRow[]) =>
  [...rows].sort((a, b) =>
    a.medicine.name.localeCompare(b.medicine.name, "fr"),
  );

/** What the pharmacy has: one row per medicine, changed with one click. */
export function StockManager({
  pharmacyId,
  stock,
  onChange,
}: {
  pharmacyId: string;
  stock: PharmacyStockRow[];
  onChange: (stock: PharmacyStockRow[], message: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [matches, setMatches] = useState<Medicine[]>([]);
  const [busy, setBusy] = useState<string>();
  const [error, setError] = useState<string>();
  const [focusRow, setFocusRow] = useState<string>();

  // Suggests medicines from CareLink's list while the name is typed.
  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      const clear = setTimeout(() => setMatches([]));
      return () => clearTimeout(clear);
    }
    let ignore = false;
    const wait = setTimeout(() => {
      api<MedicineSearchResult>(`/medicines?q=${encodeURIComponent(q)}`).then(
        (result) => !ignore && setMatches(result.items.slice(0, 6)),
        () => !ignore && setMatches([]),
      );
    }, 300);
    return () => {
      ignore = true;
      clearTimeout(wait);
    };
  }, [query]);

  // After adding a medicine, the keyboard goes to its row.
  useEffect(() => {
    if (!focusRow) return;
    document.getElementById(`stock-${focusRow}`)?.focus();
    const done = setTimeout(() => setFocusRow(undefined));
    return () => clearTimeout(done);
  }, [focusRow, stock]);

  function failed(caught: unknown) {
    setError(
      caught instanceof ApiError && caught.status === 401
        ? "Votre session a expiré. Reconnectez-vous."
        : "Le stock n’a pas été changé : le service ne répond pas. Réessayez.",
    );
  }

  async function save(medicineId: string, status: StockStatus) {
    if (busy) return;
    setBusy(medicineId);
    setError(undefined);
    try {
      const row = await api<PharmacyStockRow>(
        `/pharmacies/${pharmacyId}/stock/${medicineId}`,
        { method: "PUT", body: { status } },
      );
      const others = stock.filter((item) => item.medicine.id !== medicineId);
      const isNew = others.length === stock.length;
      onChange(
        sortRows([...others, row]),
        `${nameOf(row.medicine)} : ${textOf(status).toLowerCase()}.`,
      );
      if (isNew) {
        setQuery("");
        setMatches([]);
        setFocusRow(medicineId);
      }
    } catch (caught) {
      failed(caught);
    } finally {
      setBusy(undefined);
    }
  }

  async function remove(row: PharmacyStockRow) {
    if (busy) return;
    setBusy(row.medicine.id);
    setError(undefined);
    try {
      await api(`/pharmacies/${pharmacyId}/stock/${row.medicine.id}`, {
        method: "DELETE",
      });
      onChange(
        stock.filter((item) => item.medicine.id !== row.medicine.id),
        `${nameOf(row.medicine)} retiré de la liste.`,
      );
      document.getElementById("stock-search")?.focus();
    } catch (caught) {
      failed(caught);
    } finally {
      setBusy(undefined);
    }
  }

  const listed = new Set(stock.map((row) => row.medicine.id));
  return (
    <section aria-labelledby="stock" className={card}>
      <h2 id="stock" className={cardTitle}>
        Stock
      </h2>
      <p className={`mt-1 ${muted}`}>
        Les patients voient ces médicaments sur leur page « Où le trouver ».
      </p>

      <label htmlFor="stock-search" className="mt-4 block font-semibold">
        Ajouter un médicament
      </label>
      <input
        id="stock-search"
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        maxLength={100}
        placeholder="Marque ou molécule"
        aria-describedby="stock-search-help"
        className={`${field} mt-1 block w-full`}
      />
      <p id="stock-search-help" className={`mt-1 text-sm ${muted}`}>
        Choisissez-le dans la liste : il est ajouté comme disponible.
      </p>
      {matches.length > 0 && (
        <ul aria-label="Médicaments trouvés" className="mt-2 grid gap-1">
          {matches.map((medicine) => (
            <li key={medicine.id}>
              <button
                type="button"
                disabled={listed.has(medicine.id) || Boolean(busy)}
                onClick={() => save(medicine.id, "available")}
                className="min-h-11 w-full rounded-xl px-3 py-2 text-left hover:bg-[#E6F5F1] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <span className="font-semibold">
                  {medicine.name} {medicine.dosage}
                </span>{" "}
                <span className={muted}>
                  {medicine.molecule}, {medicine.form}
                  {listed.has(medicine.id) && " (déjà dans la liste)"}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {error && (
        <p role="alert" className={`mt-4 ${badNotice}`}>
          {error}
        </p>
      )}

      {stock.length === 0 ? (
        <p className={`mt-5 ${muted}`}>
          Aucun médicament pour l’instant. Ajoutez ceux que les patients
          cherchent le plus.
        </p>
      ) : (
        <ul className="mt-5 divide-y divide-[#DCEBE8]">
          {stock.map((row) => {
            const name = nameOf(row.medicine);
            return (
              <li key={row.medicine.id} className="py-4">
                <h3
                  id={`stock-${row.medicine.id}`}
                  tabIndex={-1}
                  className="font-semibold"
                >
                  {name}
                </h3>
                <p className={`text-sm ${muted}`}>
                  {row.medicine.molecule}, {row.medicine.form}. Mis à jour le{" "}
                  {dateFormat.format(new Date(row.updatedAt))}
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <div
                    role="group"
                    aria-label={`Stock de ${name}`}
                    className="flex flex-wrap gap-2"
                  >
                    {choices.map((choice) => (
                      <button
                        key={choice.status}
                        type="button"
                        aria-pressed={row.status === choice.status}
                        disabled={Boolean(busy)}
                        onClick={() =>
                          row.status !== choice.status &&
                          save(row.medicine.id, choice.status)
                        }
                        className="min-h-11 rounded-xl border border-[#6F918B] bg-white px-3 font-semibold hover:bg-[#E6F5F1] disabled:cursor-not-allowed disabled:opacity-60 aria-pressed:border-[#0F766E] aria-pressed:bg-[#0F766E] aria-pressed:text-white"
                      >
                        {choice.text}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    disabled={Boolean(busy)}
                    onClick={() => remove(row)}
                    className="min-h-11 rounded-xl px-3 font-semibold text-red-800 underline underline-offset-4 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    Retirer<span className="sr-only"> {name}</span>
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
