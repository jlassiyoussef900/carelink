import Form from "next/form";
import Link from "next/link";
import { Icon } from "@/components/icons";
import { consultationText, languageText } from "@/lib/doctor-labels";
import { card, field, link, primaryButton } from "@/lib/doctor-theme";
import type { City, Specialty } from "@/lib/types";
import { byGovernorate } from "./by-governorate";
import { type SearchFilters, sortText, withinText } from "./search-params";

const fieldClass = `${field} mt-1 block w-full font-normal`;

/** A list of fixed choices; the first one means "no filter". */
function Choice({
  label,
  name,
  any,
  choices,
  value,
}: {
  label: string;
  name: string;
  any: string;
  choices: Record<string, string>;
  value: string;
}) {
  return (
    <label className="block font-semibold">
      {label}
      <select name={name} defaultValue={value} className={fieldClass}>
        <option value="">{any}</option>
        {Object.entries(choices).map(([key, text]) => (
          <option key={key} value={key}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );
}

export function SearchForm({
  filters,
  specialties,
  cities,
}: {
  filters: SearchFilters;
  specialties: Specialty[];
  cities: City[];
}) {
  const moreFilters = Boolean(
    filters.within ||
    filters.consultationType ||
    filters.language ||
    filters.sort,
  );
  return (
    // A GET form: the filters go into the URL. `key` makes the fields show the
    // new URL's values after each search instead of keeping what was typed.
    <Form
      action="/doctors"
      key={JSON.stringify(filters)}
      role="search"
      className={`${card} grid gap-4 sm:p-5`}
    >
      <label className="block font-semibold">
        Nom du médecin
        <input
          type="search"
          name="q"
          defaultValue={filters.q}
          maxLength={100}
          placeholder="ex. Amira Trabelsi"
          className={fieldClass}
        />
      </label>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
        <label className="block font-semibold">
          Spécialité
          <select
            name="specialtyId"
            defaultValue={filters.specialtyId}
            className={fieldClass}
          >
            <option value="">Toutes les spécialités</option>
            {specialties.map((specialty) => (
              <option key={specialty.id} value={specialty.id}>
                {specialty.name}
              </option>
            ))}
          </select>
        </label>

        <label className="block font-semibold">
          Ville
          <select
            name="cityId"
            defaultValue={filters.cityId}
            className={fieldClass}
          >
            <option value="">Toutes les villes</option>
            {byGovernorate(cities).map(([governorate, group]) => (
              <optgroup
                key={governorate}
                label={`Gouvernorat : ${governorate}`}
              >
                {group.map((city) => (
                  <option key={city.id} value={city.id}>
                    {city.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
      </div>

      {/* Closed fields are still sent, so no filter is lost. */}
      <details open={moreFilters} className="group">
        <summary className={`${link} flex min-h-11 cursor-pointer items-center gap-1`}>
          Plus de filtres
          <Icon
            name="chevron"
            className="size-4 group-open:rotate-180 motion-safe:transition-transform"
          />
        </summary>
        <div className="mt-2 grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
          <Choice
            label="Disponibilité"
            name="within"
            any="Toutes les dates"
            choices={withinText}
            value={filters.within}
          />
          <Choice
            label="Type de consultation"
            name="consultationType"
            any="Tous les types"
            choices={consultationText}
            value={filters.consultationType}
          />
          <Choice
            label="Langue parlée"
            name="language"
            any="Toutes les langues"
            choices={languageText}
            value={filters.language}
          />
          <Choice
            label="Trier par"
            name="sort"
            any="Nom"
            choices={sortText}
            value={filters.sort}
          />
        </div>
      </details>

      <div className="flex flex-wrap items-center gap-4">
        <button
          type="submit"
          className={primaryButton}
        >
          Rechercher
        </button>
        <Link
          href="/doctors"
          className={`${link} inline-flex min-h-11 items-center`}
        >
          Effacer
        </Link>
      </div>
    </Form>
  );
}
