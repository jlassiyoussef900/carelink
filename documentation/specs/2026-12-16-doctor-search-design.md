# Design: `feature/doctor-search` (search API + page)

Owner: Youssef. Status: design agreed 2026-12-16, not built yet.
Depends on: `feature/doctor-profiles` (merged): `DoctorProfile`, `Specialty`, `City`, `GET /specialties`, `GET /cities`, `GET /doctors/:id`.
Does not need `feature/auth`: search is public. Only the links from the home page and header wait for PR #5 (see "Order of work").

## Decisions

| Question | Decision | Why |
|---|---|---|
| Page language | **French** | Same as the doctor profile pages it links to; the specialty names are French |
| Place filter | **City only**, one dropdown grouped by governorate (`<optgroup>`) | Matches the MVP ("search by city"); the grouping gives the governorate context for free |
| Name matching | **Each word must appear in the first or last name**, case ignored, accents not ignored | No schema change; names in Latin letters rarely have accents, and accented specialties are picked from a dropdown |
| How the page works | **Server-rendered, filters in the URL**, plain GET form | Shareable links, back button works, works without JavaScript, same pattern as `/doctors/[id]` |
| Validation | **Zod** (`@Query({ schema })`) | The style chosen for new code (decision log 2026-12-16) |
| Where the code goes | In Oumayma's `doctors/` module, reusing `publicFields` and `flatten()` | One definition of what is public; a copy could drift and leak a field |

## API (`apps/api/src/doctors/`)

### Endpoint

`GET /api/doctors?q=&specialtyId=&cityId=&page=`. Public (no login).

| Parameter | Rule | Invalid |
|---|---|---|
| `q` | Optional. Trimmed, at most 100 characters. Split on spaces; at most 5 words (more is a 400). Empty means no name filter | 400 |
| `specialtyId`, `cityId` | Optional whole numbers from 1 to 2147483647 (PostgreSQL `integer`), digits only; an empty value counts as absent. An id that doesn't exist gives no results, not an error | 400 otherwise |
| `page` | Optional whole number from 1 to 1000, default 1. A page after the last one gives `items: []` | 400 otherwise |

`q` may not contain the NUL character (PostgreSQL refuses it). These limits were added after the code review, so that no query string can cause a 500.

Unknown query parameters are refused (strict schema, 400), the same as the profile body.

Answer (200):

```json
{
  "items": [{ "id": "...", "firstName": "Karim", "lastName": "Demo-Gharbi", "bio": "...",
              "clinicAddress": "...", "specialty": { "id": 2, "name": "Cardiologie", "nameAr": "..." },
              "city": { "id": 3, "name": "Ariana", "nameAr": "...", "governorate": "Ariana" } }],
  "total": 4,
  "page": 1,
  "pageSize": 20
}
```

Each item has exactly the fields of the public profile (`publicFields`): never the licence number, email or phone.

### Rules

- Only doctors with `verificationStatus = verified` **and** an account with `status = active`, the same rule as `GET /doctors/:id`.
- Name: for each word, `firstName` **or** `lastName` contains it (case-insensitive). All words must match. `%` and `_` typed by the user match literally (checked by a test; escape them if Prisma does not).
- Order: `lastName`, then `firstName`, then `id` (so pages are stable).
- Page size 20. `total` and the page come from one transaction (`count` + `findMany`).

### Files

| File | Job |
|---|---|
| `doctor-search.ts` (new) | `searchDoctorsSchema` (Zod) and `buildSearchWhere(query)`: the Prisma `where`, a pure function |
| `doctor-search.spec.ts` (new) | Unit tests for the schema and `buildSearchWhere` |
| `doctors.service.ts` (Oumayma's, small change) | New `searchDoctors(query)` using `publicFields` and `flatten()` |
| `doctors.controller.ts` (Oumayma's, small change) | New `@Get()` route. It has no path, so it can't clash with `me` or `:id` |
| `test/doctor-search.e2e-spec.ts` (new) | e2e tests on Neon |

## Web (`apps/web/src/app/doctors/`)

Inside Oumayma's `doctors/layout.tsx` (French, white, narrow column, teal).

| File | Job |
|---|---|
| `page.tsx` (new) | Server component. Reads `searchParams`, loads search results, specialties and cities in parallel with `api()`, renders the form, count, cards and paging |
| `search-form.tsx` (new) | The GET form (no client JavaScript needed) |
| `doctor-card.tsx` (new) | One result: specialty, "Dr First Last", "Vérifié" badge, city and clinic address. The whole card links to `/doctors/[id]` |
| `loading.tsx`, `error.tsx` (new) | "Recherche en cours…"; "La recherche ne répond pas" + "Réessayer" (same style as her profile error page) |
| `lib/types.ts` (change) | `DoctorSearchResult` (`items`, `total`, `page`, `pageSize`) |

Page layout:

```
Trouver un médecin
  Nom du médecin   [ ex. Amira Trabelsi ]
  Spécialité       [ Toutes les spécialités ▾ ]
  Ville            [ Toutes les villes ▾ ]      (grouped by governorate)
  [ Rechercher ]   Effacer
4 médecins trouvés
  [card] [card] ...
  ← Précédent   Page 1 sur 2   Suivant →        (only when there is more than one page)
```

Behaviour:

- "Rechercher" reloads `/doctors?q=…&specialtyId=…&cityId=…`. The browser also sends empty fields (`?q=&cityId=`); an empty value means "no filter", both on the page and in the API. The fields show the values from the URL.
- "Effacer" is a link to `/doctors`. With no filters the page lists all verified doctors.
- Paging links keep the current filters.
- Result count: "1 médecin trouvé" / "N médecins trouvés", in an element with `aria-live="polite"`.

States:

| State | What the patient sees |
|---|---|
| Loading | `loading.tsx`: "Recherche en cours…" |
| No results | "Aucun médecin ne correspond à votre recherche." + "Effacer les filtres" link |
| Bad URL values (e.g. `page=abc`, typed by hand) | The page drops the bad values before calling the API and shows the results without them; never an error page |
| API down | `error.tsx`: "La recherche ne répond pas" + "Réessayer" |

Accessibility: every field has a `<label>`, the count is announced, the cards are real links.

## Tests

- **Unit** (`doctor-search.spec.ts`): the schema accepts empty input and empty values (`cityId=''`) and defaults `page` to 1; refuses `page=0`, `cityId=-1`, `cityId=abc`, more than 5 words, more than 100 characters and unknown parameters; `buildSearchWhere` always contains the verified + active rule, adds one AND item per word with first-or-last-name OR, and adds `specialtyId` / `cityId` only when given.
- **e2e on Neon** (`doctor-search.e2e-spec.ts`, read-only, uses the seed data):
  - no filters: the 4 verified doctors, sorted by last name; Rania (pending) never appears;
  - `q=amira` and `q=AMIRA trab` find only Amira; `q=amira gharbi` finds nobody;
  - `specialtyId` of Cardiologie finds only Karim; `cityId` of Sfax finds only Nizar; a non-existent id gives `total: 0`;
  - `q=%` finds nobody (wildcards are literal);
  - no item has `licenseNumber`, `email` or `phone`;
  - `page=0`, `cityId=abc` and an unknown parameter give 400.
- **Manual** in the browser: each filter, combined filters, Effacer, empty result, a card opens the profile, API stopped shows the error page.

## Order of work

1. API (schema, where-builder, service, route) with tests.
2. Page, form, cards, states.
3. Docs: 03 (search requirements), 09 (endpoint), 11 (page), 13 (decisions), CLAUDE.md.
4. **After PR #5 (auth) is merged:** merge `main`, then add "Trouver un médecin" to the home page and the header. If PR #5 is still open when the rest is done, open this PR without the links and add them in a small follow-up.

## Out of scope

Next free slot (needs `feature/availability`), map or distance, sorting options, accent-insensitive search (would need the `unaccent` extension, a migration on Oumayma's schema), governorate filter (easy to add later as another parameter).
