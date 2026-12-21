import type { Metadata } from "next";
import Link from "next/link";
import { api } from "@/lib/api";
import { link, muted, pageTitle } from "@/lib/doctor-theme";
import type { City, DoctorSearchResult, Specialty } from "@/lib/types";
import { DoctorCard } from "./doctor-card";
import { SearchForm } from "./search-form";
import { readFilters, toQueryString } from "./search-params";
import { DeskArt } from "@/components/illustrations";
import { PageIntro } from "@/components/page-intro";

export const metadata: Metadata = { title: "Trouver un médecin | CareLink" };

function countText(total: number) {
  if (total === 0) return "Aucun médecin ne correspond à votre recherche.";
  return total === 1 ? "1 médecin trouvé" : `${total} médecins trouvés`;
}

export default async function DoctorSearchPage(props: PageProps<"/doctors">) {
  const filters = readFilters(await props.searchParams);
  const [result, specialties, cities] = await Promise.all([
    api<DoctorSearchResult>(`/doctors${toQueryString(filters)}`),
    api<Specialty[]>("/specialties"),
    api<City[]>("/cities"),
  ]);
  const pageCount = Math.max(1, Math.ceil(result.total / result.pageSize));
  const pageLink = (page: number) => `/doctors${toQueryString(filters, page)}`;

  return (
    <>
      <PageIntro art={<DeskArt />}>
        <h1 className={pageTitle}>Trouver un médecin</h1>
        <p className={`mt-2 text-lg ${muted}`}>
          Tous les médecins affichés ont été vérifiés.
        </p>
      </PageIntro>
      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[19rem_1fr] lg:gap-8">
        <SearchForm
          filters={filters}
          specialties={specialties}
          cities={cities}
        />
        <div className="min-w-0">
          <p aria-live="polite" className="font-semibold">
            {countText(result.total)}
          </p>

          {result.items.length > 0 ? (
            <ul className="mt-3 space-y-4">
              {result.items.map((doctor) => (
                <DoctorCard key={doctor.id} doctor={doctor} />
              ))}
            </ul>
          ) : result.total > 0 ? (
            // A link to a page after the last one.
            <p className="mt-3">
              Cette page n’existe pas.{" "}
              <Link href={pageLink(1)} className={link}>
                Revenir à la première page
              </Link>
            </p>
          ) : (
            <p className="mt-3">
              <Link href="/doctors" className={link}>
                Effacer les filtres
              </Link>
            </p>
          )}

          {pageCount > 1 && result.items.length > 0 && (
            <nav
              aria-label="Pages de résultats"
              className="mt-8 flex items-center justify-between"
            >
              {filters.page > 1 ? (
                <Link href={pageLink(filters.page - 1)} className={link}>
                  ← Précédent
                </Link>
              ) : (
                <span />
              )}
              <span>
                Page {filters.page} sur {pageCount}
              </span>
              {filters.page < pageCount ? (
                <Link href={pageLink(filters.page + 1)} className={link}>
                  Suivant →
                </Link>
              ) : (
                <span />
              )}
            </nav>
          )}
        </div>
      </div>
    </>
  );
}
