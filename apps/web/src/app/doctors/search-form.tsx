import Form from "next/form";
import Link from "next/link";
import { consultationText, languageText } from "@/lib/doctor-labels";
import type { City, Specialty } from "@/lib/types";
import { type SearchFilters, sortText, withinText } from "./search-params";

/** Cities grouped by governorate, both in alphabetical order. */
function byGovernorate(cities: City[]): [string, City[]][] {
  const groups = new Map<string, City[]>();
  const sorted = [...cities].sort((a, b) => a.name.localeCompare(b.name, "fr"));
  for (const city of sorted) {
    groups.set(city.governorate, [
      ...(groups.get(city.governorate) ?? []),
      city,
    ]);
  }
  return [...groups].sort(([a], [b]) => a.localeCompare(b, "fr"));
}

const fieldClass =
  "mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-normal focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700";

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
    <label className="block text-sm font-medium">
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
  return (
    // A GET form: the filters go into the URL. `key` makes the fields show the
    // new URL's values after each search instead of keeping what was typed.
    <Form
      action="/doctors"
      key={JSON.stringify(filters)}
      role="search"
      className="mt-6 space-y-4 rounded-xl border border-slate-200 p-5"
    >
      <label className="block text-sm font-medium">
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

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium">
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

        <label className="block text-sm font-medium">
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

      <div className="flex items-center gap-4">
        <button
          type="submit"
          className="rounded-lg bg-teal-700 px-4 py-2.5 font-medium text-white hover:bg-teal-800"
        >
          Rechercher
        </button>
        <Link href="/doctors" className="text-sm text-slate-600 underline">
          Effacer
        </Link>
      </div>
    </Form>
  );
}
