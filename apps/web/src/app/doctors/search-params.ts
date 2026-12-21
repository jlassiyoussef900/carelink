import { consultationText, languageText } from "@/lib/doctor-labels";

/** "Free within": the days the API accepts, today included. */
export const withinText = {
  "1": "Aujourd’hui",
  "3": "Dans les 3 jours",
  "7": "Dans les 7 jours",
};
export const sortText = { nextSlot: "Premier créneau libre" };

/** The search filters, as they appear in the URL and the form. */
export type SearchFilters = {
  q: string;
  specialtyId: string;
  cityId: string;
  language: string;
  consultationType: string;
  within: string;
  sort: string;
  page: number;
};

type RawParams = { [key: string]: string | string[] | undefined };

const first = (value: string | string[] | undefined) =>
  (Array.isArray(value) ? value[0] : value) ?? "";

/** The value if it is one of the choices, otherwise no filter. */
const choice = (value: string | string[] | undefined, choices: object) =>
  Object.hasOwn(choices, first(value)) ? first(value) : "";

const isId = (value: string) => /^[1-9]\d{0,8}$/.test(value);
/** Same limit as the API (MAX_PAGE in apps/api/src/doctors/doctor-search.ts). */
const MAX_PAGE = 1000;

/**
 * Reads the filters from the URL and fixes or drops what the API would refuse
 * (a hand-typed `page=abc`...), so the page never fails on a bad link.
 * A name that is too long is shortened to the first 5 words and 100 characters
 * instead of being ignored, so the search still filters.
 */
export function readFilters(params: RawParams): SearchFilters {
  const words = first(params.q).replace(/\0/g, "").split(/\s+/).filter(Boolean);
  const q = words.slice(0, 5).join(" ").slice(0, 100).trim();
  const specialtyId = first(params.specialtyId);
  const cityId = first(params.cityId);
  const page = first(params.page);
  return {
    q,
    specialtyId: isId(specialtyId) ? specialtyId : "",
    cityId: isId(cityId) ? cityId : "",
    language: choice(params.language, languageText),
    consultationType: choice(params.consultationType, consultationText),
    within: choice(params.within, withinText),
    sort: choice(params.sort, sortText),
    page: isId(page) && Number(page) <= MAX_PAGE ? Number(page) : 1,
  };
}

/** `?q=…&cityId=…` with only the filters that are set. Used for the API call and the links. */
export function toQueryString(filters: SearchFilters, page = filters.page) {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.specialtyId) params.set("specialtyId", filters.specialtyId);
  if (filters.cityId) params.set("cityId", filters.cityId);
  if (filters.language) params.set("language", filters.language);
  if (filters.consultationType) {
    params.set("consultationType", filters.consultationType);
  }
  if (filters.within) params.set("within", filters.within);
  if (filters.sort) params.set("sort", filters.sort);
  if (page > 1) params.set("page", String(page));
  const text = params.toString();
  return text ? `?${text}` : "";
}
