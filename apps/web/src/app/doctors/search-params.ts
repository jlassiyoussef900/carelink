/** The search filters, as they appear in the URL and the form. */
export type SearchFilters = {
  q: string;
  specialtyId: string;
  cityId: string;
  page: number;
};

type RawParams = { [key: string]: string | string[] | undefined };

const first = (value: string | string[] | undefined) =>
  (Array.isArray(value) ? value[0] : value) ?? "";

const isId = (value: string) => /^[1-9]\d{0,8}$/.test(value);
/** Same limit as the API (MAX_PAGE in apps/api/src/doctors/doctor-search.ts). */
const MAX_PAGE = 1000;

/**
 * Reads the filters from the URL and drops what the API would refuse
 * (a hand-typed `page=abc`, too many words...), so the page never fails on a bad link.
 */
export function readFilters(params: RawParams): SearchFilters {
  const q = first(params.q).trim().replace(/\s+/g, " ");
  const wordCount = q ? q.split(" ").length : 0;
  const specialtyId = first(params.specialtyId);
  const cityId = first(params.cityId);
  const page = first(params.page);
  return {
    q: q.length <= 100 && wordCount <= 5 && !q.includes("\0") ? q : "",
    specialtyId: isId(specialtyId) ? specialtyId : "",
    cityId: isId(cityId) ? cityId : "",
    page: isId(page) && Number(page) <= MAX_PAGE ? Number(page) : 1,
  };
}

/** `?q=…&cityId=…` with only the filters that are set. Used for the API call and the links. */
export function toQueryString(filters: SearchFilters, page = filters.page) {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.specialtyId) params.set("specialtyId", filters.specialtyId);
  if (filters.cityId) params.set("cityId", filters.cityId);
  if (page > 1) params.set("page", String(page));
  const text = params.toString();
  return text ? `?${text}` : "";
}
