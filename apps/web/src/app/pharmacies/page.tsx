import type { Metadata } from "next";
import Link from "next/link";
import { api, ApiError } from "@/lib/api";
import { link, muted, pageTitle, waitNotice } from "@/lib/doctor-theme";
import type { City, Medicine, PharmacySearchResult } from "@/lib/types";
import { PharmacyCard } from "./pharmacy-card";
import { SearchForm } from "./search-form";
import { readFilters, toQueryString } from "./search-params";
import { PharmacyArt } from "@/components/illustrations";
import { PageIntro } from "@/components/page-intro";

export const metadata: Metadata = { title: "Pharmacies | CareLink" };

function countText(total: number) {
  if (total === 0) return "Aucune pharmacie ne correspond à votre recherche.";
  return total === 1 ? "1 pharmacie trouvée" : `${total} pharmacies trouvées`;
}

/** The medicine searched for, or null if the link names an unknown one. */
async function getMedicine(id: string) {
  if (!id) return null;
  try {
    return await api<Medicine>(`/medicines/${id}`);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

export default async function PharmaciesPage(props: PageProps<"/pharmacies">) {
  const filters = readFilters(await props.searchParams);
  const [medicine, cities] = await Promise.all([
    getMedicine(filters.medicineId),
    api<City[]>("/cities"),
  ]);
  const used = { ...filters, medicineId: medicine ? filters.medicineId : "" };
  const result = await api<PharmacySearchResult>(
    `/pharmacies${toQueryString(used)}`,
  );
  const pageCount = Math.max(1, Math.ceil(result.total / result.pageSize));
  const pageLink = (page: number) => `/pharmacies${toQueryString(used, page)}`;

  return (
    <>
      <PageIntro art={<PharmacyArt />}>
        <h1 className={pageTitle}>Trouver une pharmacie</h1>
        <p className={`mt-2 text-lg ${muted}`}>
          Ouverte maintenant, de garde cette nuit, ou qui a votre médicament.
        </p>
      </PageIntro>
      {medicine && (
        <p className={`mt-4 ${waitNotice}`}>
          Pharmacies qui disent avoir{" "}
          <strong>
            {medicine.name} {medicine.dosage}
          </strong>
          . Appelez avant de vous déplacer : le stock change vite.{" "}
          <Link
            href={`/pharmacies${toQueryString({ ...used, medicineId: "", page: 1 })}`}
            className={link}
          >
            Toutes les pharmacies
          </Link>
        </p>
      )}
      <SearchForm filters={used} cities={cities} />

      <p aria-live="polite" className="mt-8 font-semibold">
        {countText(result.total)}
      </p>
      {result.items.length > 0 ? (
        <ul className="mt-3 space-y-3">
          {result.items.map((pharmacy) => (
            <PharmacyCard key={pharmacy.id} pharmacy={pharmacy} />
          ))}
        </ul>
      ) : result.total > 0 ? (
        <p className="mt-3">
          Cette page n’existe pas.{" "}
          <Link href={pageLink(1)} className={link}>
            Revenir à la première page
          </Link>
        </p>
      ) : (
        <p className="mt-3">
          <Link href="/pharmacies" className={link}>
            Effacer les filtres
          </Link>
        </p>
      )}

      {pageCount > 1 && result.items.length > 0 && (
        <nav
          aria-label="Pages de résultats"
          className="mt-8 flex items-center justify-between"
        >
          {used.page > 1 ? (
            <Link href={pageLink(used.page - 1)} className={link}>
              ← Précédent
            </Link>
          ) : (
            <span />
          )}
          <span>
            Page {used.page} sur {pageCount}
          </span>
          {used.page < pageCount ? (
            <Link href={pageLink(used.page + 1)} className={link}>
              Suivant →
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </>
  );
}
