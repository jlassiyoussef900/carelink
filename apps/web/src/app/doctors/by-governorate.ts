import type { City } from "@/lib/types";

/** Cities grouped by governorate, both in alphabetical order. */
export function byGovernorate(cities: City[]): [string, City[]][] {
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
