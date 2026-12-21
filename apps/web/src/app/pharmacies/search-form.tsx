import Form from "next/form";
import Link from "next/link";
import { field, link, primaryButton } from "@/lib/doctor-theme";
import type { City } from "@/lib/types";
import type { PharmacyFilters } from "./search-params";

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

const check = "size-5 shrink-0 accent-[#0B6E4F]";

export function SearchForm({
  filters,
  cities,
}: {
  filters: PharmacyFilters;
  cities: City[];
}) {
  return (
    // A GET form: the filters go into the URL. `key` shows the new URL's values.
    <Form
      action="/pharmacies"
      key={JSON.stringify(filters)}
      role="search"
      className="mt-6 grid gap-4 rounded-3xl border border-[#E3E1D9] bg-white p-4 sm:grid-cols-2 sm:p-6"
    >
      <label className="block font-semibold">
        Ville
        <select
          name="cityId"
          defaultValue={filters.cityId}
          className={`${field} mt-1 block w-full font-normal`}
        >
          <option value="">Toutes les villes</option>
          {byGovernorate(cities).map(([governorate, group]) => (
            <optgroup key={governorate} label={`Gouvernorat : ${governorate}`}>
              {group.map((city) => (
                <option key={city.id} value={city.id}>
                  {city.name}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </label>
      <label className="block font-semibold">
        Nom de la pharmacie
        <input
          type="search"
          name="q"
          defaultValue={filters.q}
          maxLength={100}
          placeholder="ex. Pharmacie du Lac"
          className={`${field} mt-1 block w-full font-normal`}
        />
      </label>
      <fieldset className="sm:col-span-2">
        <legend className="font-semibold">Afficher seulement</legend>
        <div className="mt-2 flex flex-wrap gap-x-6 gap-y-2">
          <label className="flex min-h-11 items-center gap-2">
            <input
              type="checkbox"
              name="open"
              value="true"
              defaultChecked={filters.open}
              className={check}
            />
            Ouvertes maintenant
          </label>
          <label className="flex min-h-11 items-center gap-2">
            <input
              type="checkbox"
              name="duty"
              value="true"
              defaultChecked={filters.duty}
              className={check}
            />
            De garde (maintenant ou dans les 24 heures)
          </label>
        </div>
      </fieldset>
      {filters.medicineId && (
        <input type="hidden" name="medicineId" value={filters.medicineId} />
      )}
      <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
        <button type="submit" className={primaryButton}>
          Rechercher
        </button>
        <Link
          href="/pharmacies"
          className={`${link} inline-flex min-h-11 items-center`}
        >
          Effacer
        </Link>
      </div>
    </Form>
  );
}
