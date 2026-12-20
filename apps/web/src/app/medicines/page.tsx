import type { Metadata } from "next";
import { api } from "@/lib/api";
import { card, muted, pageTitle } from "@/lib/doctor-theme";
import type { MedicineSearchResult } from "@/lib/types";
import { MedicineList } from "./medicine-list";
import { MedicineSearchForm } from "./search-form";

export const metadata: Metadata = { title: "Médicaments | CareLink" };

/** Fixes what the API would refuse, so a bad link never breaks the page. */
function readText(value: string | string[] | undefined) {
  const text = (Array.isArray(value) ? value[0] : value) ?? "";
  return text.replace(/\0/g, "").trim().slice(0, 100).trim();
}

function countText({ items, total }: MedicineSearchResult) {
  if (total === 0) return "Aucun médicament trouvé";
  if (total > items.length) {
    return `${total} médicaments trouvés, voici les ${items.length} premiers`;
  }
  return total === 1 ? "1 médicament trouvé" : `${total} médicaments trouvés`;
}

export default async function MedicinesPage(props: PageProps<"/medicines">) {
  const q = readText((await props.searchParams).q);
  const result = await api<MedicineSearchResult>(
    `/medicines${q && `?${new URLSearchParams({ q })}`}`,
  );

  return (
    <>
      <h1 className={pageTitle}>Trouvez votre médicament</h1>
      <p className={`mt-3 max-w-2xl text-lg ${muted}`}>
        Voyez s’il est disponible. S’il manque, voyez les autres marques avec la
        même molécule.
      </p>
      <MedicineSearchForm q={q} />

      <section className={`${card} mt-6`}>
        <h2 aria-live="polite" className="text-lg font-bold">
          {countText(result)}
        </h2>
        {result.total === 0 ? (
          <p className={`mt-2 ${muted}`}>
            Vérifiez le nom écrit sur la boîte, ou cherchez la molécule.
          </p>
        ) : (
          <>
            <MedicineList medicines={result.items} />
            <p className={`mt-2 text-sm ${muted}`}>
              Les dessins montrent la forme du médicament, pas son apparence
              exacte.
            </p>
          </>
        )}
      </section>
    </>
  );
}
