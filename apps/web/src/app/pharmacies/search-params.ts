/** The search filters, as they appear in the URL and the form. */
export type PharmacyFilters = {
  q: string;
  cityId: string;
  open: boolean;
  duty: boolean;
  medicineId: string;
  page: number;
};

type RawParams = { [key: string]: string | string[] | undefined };

const first = (value: string | string[] | undefined) =>
  (Array.isArray(value) ? value[0] : value) ?? "";

const isId = (value: string) => /^[1-9]\d{0,8}$/.test(value);
const isUuid = (value: string) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
/** Same limit as the API (MAX_PAGE in apps/api/src/doctors/doctor-search.ts). */
const MAX_PAGE = 1000;

/**
 * Reads the filters from the URL and drops what the API would refuse, so the
 * page never fails on a hand-typed link.
 */
export function readFilters(params: RawParams): PharmacyFilters {
  const words = first(params.q).replace(/\0/g, "").split(/\s+/).filter(Boolean);
  const cityId = first(params.cityId);
  const medicineId = first(params.medicineId);
  const page = first(params.page);
  return {
    q: words.slice(0, 5).join(" ").slice(0, 100).trim(),
    cityId: isId(cityId) ? cityId : "",
    open: first(params.open) === "true",
    duty: first(params.duty) === "true",
    medicineId: isUuid(medicineId) ? medicineId : "",
    page: isId(page) && Number(page) <= MAX_PAGE ? Number(page) : 1,
  };
}

/** `?q=…&cityId=…` with only the filters that are set. Used for the API call and the links. */
export function toQueryString(filters: PharmacyFilters, page = filters.page) {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.cityId) params.set("cityId", filters.cityId);
  if (filters.open) params.set("open", "true");
  if (filters.duty) params.set("duty", "true");
  if (filters.medicineId) params.set("medicineId", filters.medicineId);
  if (page > 1) params.set("page", String(page));
  const text = params.toString();
  return text ? `?${text}` : "";
}
