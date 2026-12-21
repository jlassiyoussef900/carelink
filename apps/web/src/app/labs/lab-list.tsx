"use client";

import { useState, type FormEvent } from "react";
import { LoadProblem } from "@/components/load-problem";
import {
  card,
  cardTitle,
  field,
  muted,
  primaryButton,
  secondaryButton,
  title,
} from "@/lib/doctor-theme";
import type { City, LabSearchResult } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { delayText, priceText } from "./labels";
import { LabMark } from "@/components/marks";

/** Search by city and name, then each lab with its analyses. */
export function LabList() {
  const cities = useApi<City[]>("/cities");
  const [query, setQuery] = useState({ cityId: "", q: "", page: 1 });
  const params = new URLSearchParams({
    cityId: query.cityId,
    q: query.q,
    page: String(query.page),
  });
  const found = useApi<LabSearchResult>(`/labs?${params}`);

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    setQuery({
      cityId: String(values.get("cityId") ?? ""),
      q: String(values.get("q") ?? "").trim(),
      page: 1,
    });
  }

  const sortedCities = [...(cities.data ?? [])].sort((a, b) =>
    a.name.localeCompare(b.name, "fr"),
  );
  const data = found.data;
  const pages = data ? Math.ceil(data.total / data.pageSize) : 0;

  return (
    <>
      <form
        role="search"
        onSubmit={search}
        className={`${card} mt-6 grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end`}
      >
        <label className="grid gap-1 font-semibold">
          Ville
          <select
            name="cityId"
            defaultValue=""
            className={`${field} font-normal`}
          >
            <option value="">Toutes les villes</option>
            {sortedCities.map((city) => (
              <option key={city.id} value={city.id}>
                {city.name}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 font-semibold">
          Nom du laboratoire
          <input name="q" maxLength={100} className={`${field} font-normal`} />
        </label>
        <button type="submit" className={primaryButton}>
          Chercher
        </button>
      </form>

      <section aria-labelledby="results" className="mt-8">
        <h2 id="results" className={cardTitle}>
          Résultats
        </h2>
        {found.failed ? (
          <LoadProblem onRetry={found.reload} />
        ) : !data ? (
          <p role="status" className="mt-3">
            Chargement…
          </p>
        ) : (
          <>
            <p role="status" className={`mt-2 ${muted}`}>
              {data.total === 0
                ? "Aucun laboratoire ne correspond."
                : `${data.total} laboratoire${data.total > 1 ? "s" : ""}`}
            </p>
            <ul className="mt-3 grid gap-4 lg:grid-cols-2">
              {data.items.map((lab) => (
                <li key={lab.id} id={`lab-${lab.id}`}>
                  <article className={card} aria-labelledby={`name-${lab.id}`}>
                    <div className="flex items-center gap-3">
                      <LabMark className="size-11 shrink-0" />
                      <h3 id={`name-${lab.id}`} className={`${title} text-2xl`}>
                        {lab.name}
                      </h3>
                    </div>
                    <p className={muted}>
                      {lab.address}, {lab.city.name}
                    </p>
                    {lab.phone && (
                      <p className="mt-1">
                        <a href={`tel:${lab.phone.replaceAll(" ", "")}`}>
                          {lab.phone}
                        </a>
                      </p>
                    )}
                    <h4 className="mt-4 font-semibold">Analyses</h4>
                    {lab.services.length === 0 ? (
                      <p className={muted}>Pas encore de liste.</p>
                    ) : (
                      <ul className="mt-1 divide-y divide-[#E3E1D9]">
                        {lab.services.map((service) => (
                          <li
                            key={service.id}
                            className="flex flex-wrap justify-between gap-x-4 py-2"
                          >
                            <span>{service.name}</span>
                            <span className={`text-sm ${muted}`}>
                              {[
                                priceText(service.price),
                                delayText(service.delayDays),
                              ]
                                .filter(Boolean)
                                .join(" · ")}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </article>
                </li>
              ))}
            </ul>
            {pages > 1 && (
              <nav
                aria-label="Pages"
                className="mt-4 flex flex-wrap items-center gap-3"
              >
                <button
                  type="button"
                  disabled={query.page <= 1}
                  onClick={() => setQuery({ ...query, page: query.page - 1 })}
                  className={secondaryButton}
                >
                  Page précédente
                </button>
                <span>
                  Page {query.page} sur {pages}
                </span>
                <button
                  type="button"
                  disabled={query.page >= pages}
                  onClick={() => setQuery({ ...query, page: query.page + 1 })}
                  className={secondaryButton}
                >
                  Page suivante
                </button>
              </nav>
            )}
          </>
        )}
      </section>
    </>
  );
}
