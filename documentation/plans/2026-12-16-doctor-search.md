# `feature/doctor-search` Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Patients can search verified doctors by name, specialty and city, on a French page at `/doctors` backed by a public `GET /api/doctors` endpoint.

**Architecture:** The API adds a Zod-validated `@Get()` route to Oumayma's `DoctorsController`. A pure `buildSearchWhere()` builds the Prisma filter (verified + active, each word in first or last name, optional specialty and city), and `DoctorsService.searchDoctors()` runs `count` + `findMany` in one transaction with her `publicFields` and `flatten()`. The web page is a server component that reads the filters from the URL, calls the API with `api()`, and renders a `next/form` GET form, result cards and paging links.

**Tech Stack:** NestJS 12 (ESM, Vitest), Zod 4.6 with `@Query({ schema })`, Prisma 7, Next.js 16.5 App Router (`next/form`, `searchParams` as a Promise), React 19, Tailwind 4.

**Spec:** `documentation/specs/2026-12-16-doctor-search-design.md`

**Conventions for every task:**
- Work on branch `feature/doctor-search`. Run commands from the repo root unless a step says otherwise.
- ESM: relative imports in `apps/api` end in `.js`. Tests use `vi`/globals from Vitest. API code uses single quotes; the files in `apps/web/src/app/doctors/` use double quotes (Oumayma's style there).
- Before each commit run `git checkout -- apps/api/tsconfig.build.tsbuildinfo` (the build rewrites this tracked file; don't commit it).
- Every commit message ends with a blank line and `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Never print `.env.local` values.

**Checked facts this plan relies on:**
- Prisma 7 `contains` does **not** escape `%` and `_` (probe on 2026-12-16: `contains: '%'` matched all 11 users, `'Am_ra'` matched Amira). Hence `escapeLike()`.
- Seed data: verified doctors Amira Demo-Trabelsi (Médecine générale, Tunis), Karim Demo-Gharbi (Cardiologie, Ariana), Leila Demo-Mansouri (Pédiatrie, Sousse), Nizar Demo-Chaabane (Dermatologie, Sfax); pending doctor Rania Demo-Khelifi (Ophtalmologie, Nabeul).

---

## File map

**API (`apps/api/`)**

| File | Responsibility |
|---|---|
| `src/doctors/doctor-search.ts` (new) | `searchDoctorsSchema`, `SearchDoctorsQuery`, `PAGE_SIZE`, `escapeLike()`, `buildSearchWhere()` |
| `src/doctors/doctor-search.spec.ts` (new) | Unit tests for the schema and the where-builder |
| `src/doctors/doctors.service.ts` (modify) | `searchDoctors()` |
| `src/doctors/doctors.controller.ts` (modify) | `@Get()` route |
| `test/doctor-search.e2e-spec.ts` (new) | Search against the seed data on Neon |

**Web (`apps/web/src/`)**

| File | Responsibility |
|---|---|
| `lib/types.ts` (modify) | `DoctorSearchResult` |
| `app/doctors/search-params.ts` (new) | `readFilters()` (clean URL values) and `toQueryString()` |
| `app/doctors/search-form.tsx` (new) | The GET form, cities grouped by governorate |
| `app/doctors/doctor-card.tsx` (new) | One result card linking to the profile |
| `app/doctors/page.tsx` (new) | The search page |
| `app/doctors/loading.tsx`, `app/doctors/error.tsx` (new) | Loading and error states |

---

### Task 1: Search schema and filter builder (API, pure code)

**Files:**
- Create: `apps/api/src/doctors/doctor-search.ts`
- Test: `apps/api/src/doctors/doctor-search.spec.ts`

- [ ] **Step 1: Write the failing tests**

`apps/api/src/doctors/doctor-search.spec.ts`:

```ts
import {
  buildSearchWhere,
  escapeLike,
  searchDoctorsSchema,
} from './doctor-search.js';

describe('searchDoctorsSchema', () => {
  const parse = (input: Record<string, unknown>) =>
    searchDoctorsSchema.safeParse(input);

  it('accepts no filters and starts at page 1', () => {
    expect(parse({}).data).toEqual({ q: [], page: 1 });
  });

  it('treats empty form fields as "no filter"', () => {
    expect(parse({ q: '', specialtyId: '', cityId: '', page: '' }).data).toEqual(
      { q: [], page: 1 },
    );
  });

  it('splits the name into words and converts the numbers', () => {
    expect(
      parse({ q: '  Amira   Trab ', specialtyId: '2', cityId: '7', page: '3' })
        .data,
    ).toEqual({ q: ['Amira', 'Trab'], specialtyId: 2, cityId: 7, page: 3 });
  });

  it.each([
    ['page=0', { page: '0' }],
    ['a negative city', { cityId: '-1' }],
    ['a city that is not a number', { cityId: 'abc' }],
    ['a decimal specialty', { specialtyId: '1.5' }],
    ['more than 5 words', { q: 'a b c d e f' }],
    ['more than 100 characters', { q: 'a'.repeat(101) }],
    ['an unknown parameter', { sort: 'name' }],
  ])('refuses %s', (_, input) => {
    expect(parse(input).success).toBe(false);
  });
});

describe('escapeLike', () => {
  it('makes %, _ and \\ match literally', () => {
    expect(escapeLike('50%_a\\b')).toBe('50\\%\\_a\\\\b');
  });
});

describe('buildSearchWhere', () => {
  it('always keeps only verified doctors with an active account', () => {
    expect(buildSearchWhere({ q: [] })).toEqual({
      verificationStatus: 'verified',
      user: { status: 'active' },
      AND: [],
    });
  });

  it('needs every word in the first or the last name', () => {
    const where = buildSearchWhere({ q: ['amira', '50%'] });
    const nameIs = (word: string) => ({
      user: {
        OR: [
          { firstName: { contains: word, mode: 'insensitive' } },
          { lastName: { contains: word, mode: 'insensitive' } },
        ],
      },
    });
    expect(where.AND).toEqual([nameIs('amira'), nameIs('50\\%')]);
  });

  it('adds the specialty and the city only when given', () => {
    expect(buildSearchWhere({ q: [], specialtyId: 2, cityId: 7 })).toMatchObject(
      { specialtyId: 2, cityId: 7 },
    );
    const where = buildSearchWhere({ q: [] });
    expect(where).not.toHaveProperty('specialtyId');
    expect(where).not.toHaveProperty('cityId');
  });
});
```

- [ ] **Step 2: Run them to see them fail**

Run: `npm test -w api -- doctor-search`
Expected: FAIL, `Cannot find module './doctor-search.js'` (or similar).

- [ ] **Step 3: Implement**

`apps/api/src/doctors/doctor-search.ts`:

```ts
import { z } from 'zod';
import type { Prisma } from '../generated/prisma/client.js';

export const PAGE_SIZE = 20;
const MAX_WORDS = 5;

/** A form field left empty arrives as ''. It means "no filter". */
const emptyToUndefined = (value: unknown) => (value === '' ? undefined : value);

const optionalId = z.preprocess(
  emptyToUndefined,
  z.coerce.number().int().positive().optional(),
);

// strictObject: an unknown parameter is a 400, not silently ignored.
export const searchDoctorsSchema = z.strictObject({
  /** Becomes the list of words, e.g. "Amira Trab" -> ["Amira", "Trab"]. */
  q: z
    .string()
    .trim()
    .max(100)
    .optional()
    .transform((text) => (text ? text.split(/\s+/) : []))
    .refine((words) => words.length <= MAX_WORDS, {
      message: `Use at most ${MAX_WORDS} words`,
    }),
  specialtyId: optionalId,
  cityId: optionalId,
  page: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().positive().default(1),
  ),
});
export type SearchDoctorsQuery = z.infer<typeof searchDoctorsSchema>;

/**
 * Prisma passes `contains` to LIKE without escaping, so `%` and `_` would be
 * wildcards (checked on Prisma 7). Backslash is PostgreSQL's LIKE escape.
 */
export function escapeLike(text: string): string {
  return text.replace(/[\\%_]/g, '\\$&');
}

/** Who appears in the search: the same rule as the public profile, plus the filters. */
export function buildSearchWhere(
  query: Pick<SearchDoctorsQuery, 'q' | 'specialtyId' | 'cityId'>,
): Prisma.DoctorProfileWhereInput {
  return {
    verificationStatus: 'verified',
    user: { status: 'active' },
    ...(query.specialtyId !== undefined && { specialtyId: query.specialtyId }),
    ...(query.cityId !== undefined && { cityId: query.cityId }),
    // Every word must be in the first name or the last name.
    AND: query.q.map((word) => {
      const contains = {
        contains: escapeLike(word),
        mode: 'insensitive' as const,
      };
      return { user: { OR: [{ firstName: contains }, { lastName: contains }] } };
    }),
  };
}
```

- [ ] **Step 4: Run them to see them pass**

Run: `npm test -w api -- doctor-search`
Expected: PASS, 14 tests.

If "accepts no filters" fails because `z.preprocess` skips missing keys, replace `optionalId` with `z.union([z.literal('').transform(() => undefined), z.coerce.number().int().positive()]).optional()` and `page` with `z.union([z.literal('').transform(() => 1), z.coerce.number().int().positive()]).default(1)`, then run again.

- [ ] **Step 5: Lint and commit**

Run: `npm run lint -w api`
Expected: no errors.

```bash
git checkout -- apps/api/tsconfig.build.tsbuildinfo
git add apps/api/src/doctors/doctor-search.ts apps/api/src/doctors/doctor-search.spec.ts
git commit -m "feat(search): add search query schema and doctor filter builder"
```

---

### Task 2: Search service, route and e2e test

**Files:**
- Modify: `apps/api/src/doctors/doctors.service.ts`, `apps/api/src/doctors/doctors.controller.ts`
- Test: `apps/api/test/doctor-search.e2e-spec.ts`

- [ ] **Step 1: Write the failing e2e test**

`apps/api/test/doctor-search.e2e-spec.ts`:

```ts
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';

type Item = {
  id: string;
  firstName: string;
  lastName: string;
  specialty: { name: string };
  city: { name: string };
};
type Result = { items: Item[]; total: number; page: number; pageSize: number };

/** Read-only: these tests use the seed data and change nothing. */
describe.skipIf(!process.env.DATABASE_URL)('GET /doctors (search)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = module.createNestApplication();
    await app.init();
  });
  afterAll(() => app.close());

  async function search(query: Record<string, string>): Promise<Result> {
    const res = await request(app.getHttpServer())
      .get('/doctors')
      .query(query)
      .expect(200);
    return res.body as Result;
  }

  async function idOf(path: '/specialties' | '/cities', name: string) {
    const res = await request(app.getHttpServer()).get(path).expect(200);
    const found = (res.body as { id: number; name: string }[]).find(
      (row) => row.name === name,
    );
    if (!found) throw new Error(`${name} is missing from the seed data`);
    return String(found.id);
  }

  const firstNames = (result: Result) => result.items.map((d) => d.firstName);

  it('lists verified doctors by last name, never pending ones', async () => {
    const result = await search({});
    expect(result).toMatchObject({ page: 1, pageSize: 20 });
    expect(firstNames(result)).not.toContain('Rania');
    const seed = ['Nizar', 'Karim', 'Leila', 'Amira']; // Chaabane, Gharbi, Mansouri, Trabelsi
    expect(firstNames(result).filter((name) => seed.includes(name))).toEqual(
      seed,
    );
  });

  it('never returns private fields', async () => {
    const [doctor] = (await search({})).items;
    expect(doctor).toBeDefined();
    for (const field of [
      'licenseNumber',
      'verificationStatus',
      'email',
      'phone',
      'userId',
    ]) {
      expect(doctor).not.toHaveProperty(field);
    }
  });

  it('finds a doctor by part of the name, in any case', async () => {
    expect(firstNames(await search({ q: 'amira' }))).toEqual(['Amira']);
    expect(firstNames(await search({ q: 'AMIRA trab' }))).toEqual(['Amira']);
  });

  it('needs every word to match', async () => {
    expect((await search({ q: 'amira gharbi' })).total).toBe(0);
  });

  it('treats % and _ as normal characters', async () => {
    expect((await search({ q: '%' })).total).toBe(0);
    expect((await search({ q: 'Am_ra' })).total).toBe(0);
  });

  it('filters by specialty', async () => {
    const result = await search({
      specialtyId: await idOf('/specialties', 'Cardiologie'),
    });
    expect(firstNames(result)).toContain('Karim');
    expect(result.items.every((d) => d.specialty.name === 'Cardiologie')).toBe(
      true,
    );
  });

  it('filters by city', async () => {
    const result = await search({ cityId: await idOf('/cities', 'Sfax') });
    expect(firstNames(result)).toContain('Nizar');
    expect(result.items.every((d) => d.city.name === 'Sfax')).toBe(true);
  });

  it('gives no results for a specialty that does not exist', async () => {
    expect((await search({ specialtyId: '999999' })).total).toBe(0);
  });

  it('treats empty form fields as no filter', async () => {
    const all = await search({});
    const empty = await search({ q: '', specialtyId: '', cityId: '', page: '' });
    expect(empty.total).toBe(all.total);
  });

  it('gives an empty page after the last one', async () => {
    const result = await search({ page: '999' });
    expect(result.items).toEqual([]);
    expect(result.page).toBe(999);
  });

  it.each([
    { page: '0' },
    { cityId: 'abc' },
    { sort: 'name' },
    { q: 'a b c d e f' },
  ])('refuses %o with 400', async (query) => {
    await request(app.getHttpServer()).get('/doctors').query(query).expect(400);
  });
});
```

- [ ] **Step 2: Run it to see it fail**

Run: `npm run test:e2e -w api -- doctor-search`
Expected: FAIL, the requests get 404 (no `GET /doctors` route yet).

- [ ] **Step 3: Add the service method**

In `apps/api/src/doctors/doctors.service.ts`, add this import after the `verification.js` import:

```ts
import {
  buildSearchWhere,
  PAGE_SIZE,
  type SearchDoctorsQuery,
} from './doctor-search.js';
```

and add this method to `DoctorsService`, right after `getPublicProfile()`:

```ts
  /** Verified, active doctors matching the filters, PAGE_SIZE per page. */
  async searchDoctors(query: SearchDoctorsQuery) {
    const where = buildSearchWhere(query);
    const [total, profiles] = await this.prisma.$transaction([
      this.prisma.doctorProfile.count({ where }),
      this.prisma.doctorProfile.findMany({
        where,
        select: publicFields,
        // id last, so pages don't overlap when two doctors share a name.
        orderBy: [
          { user: { lastName: 'asc' } },
          { user: { firstName: 'asc' } },
          { id: 'asc' },
        ],
        skip: (query.page - 1) * PAGE_SIZE,
        take: PAGE_SIZE,
      }),
    ]);
    return {
      items: profiles.map((profile) => flatten(profile)),
      total,
      page: query.page,
      pageSize: PAGE_SIZE,
    };
  }
```

- [ ] **Step 4: Add the route**

In `apps/api/src/doctors/doctors.controller.ts`:

Change the first import line to:

```ts
import { Body, Controller, Get, Param, Put, Query } from '@nestjs/common';
```

Add after the `../common/current-user.js` import:

```ts
import { searchDoctorsSchema, type SearchDoctorsQuery } from './doctor-search.js';
```

Add this method as the **first** method of `DoctorsController` (before `getOwn`):

```ts
  // Public search. It has no path, so it can't clash with `me` or `:id`.
  @Get()
  search(@Query({ schema: searchDoctorsSchema }) query: SearchDoctorsQuery) {
    return this.doctors.searchDoctors(query);
  }
```

- [ ] **Step 5: Run the e2e test to see it pass**

Run: `npm run test:e2e -w api -- doctor-search`
Expected: PASS, 14 tests.

- [ ] **Step 6: Run everything for the API**

Run: `npm run build -w api && npm test -w api && npm run lint -w api && npm run test:e2e -w api`
Expected: all pass (her doctor profile e2e tests included).

- [ ] **Step 7: Commit**

```bash
git checkout -- apps/api/tsconfig.build.tsbuildinfo
git add apps/api/src/doctors/doctors.service.ts apps/api/src/doctors/doctors.controller.ts apps/api/test/doctor-search.e2e-spec.ts
git commit -m "feat(search): add public GET /doctors search endpoint"
```

---

### Task 3: Web types and URL filters

**Files:**
- Modify: `apps/web/src/lib/types.ts`
- Create: `apps/web/src/app/doctors/search-params.ts`

- [ ] **Step 1: Add the result type**

Append to `apps/web/src/lib/types.ts`:

```ts
/** Answer of GET /doctors (search). */
export type DoctorSearchResult = {
  items: Doctor[];
  total: number;
  page: number;
  pageSize: number;
};
```

- [ ] **Step 2: URL helpers**

`apps/web/src/app/doctors/search-params.ts`:

```ts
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
```

- [ ] **Step 3: Lint**

Run: `npm run lint -w web`
Expected: no errors. (The web app has no unit test runner; these helpers are checked by the build in Task 5 and the manual test in Task 6.)

- [ ] **Step 4: Commit**

```bash
git add apps/web/src/lib/types.ts apps/web/src/app/doctors/search-params.ts
git commit -m "feat(search): add search result type and URL filter helpers"
```

---

### Task 4: Search form and result card

**Files:**
- Create: `apps/web/src/app/doctors/search-form.tsx`, `apps/web/src/app/doctors/doctor-card.tsx`

- [ ] **Step 1: The form**

`apps/web/src/app/doctors/search-form.tsx`:

```tsx
import Form from "next/form";
import Link from "next/link";
import type { City, Specialty } from "@/lib/types";
import type { SearchFilters } from "./search-params";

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
  "mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-normal focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20";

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
        <select name="cityId" defaultValue={filters.cityId} className={fieldClass}>
          <option value="">Toutes les villes</option>
          {byGovernorate(cities).map(([governorate, group]) => (
            <optgroup key={governorate} label={`Gouvernorat de ${governorate}`}>
              {group.map((city) => (
                <option key={city.id} value={city.id}>
                  {city.name}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </label>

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
```

- [ ] **Step 2: The card**

`apps/web/src/app/doctors/doctor-card.tsx`:

```tsx
import Link from "next/link";
import type { Doctor } from "@/lib/types";

export function DoctorCard({ doctor }: { doctor: Doctor }) {
  return (
    <li>
      <Link
        href={`/doctors/${doctor.id}`}
        className="block rounded-xl border border-slate-200 p-4 hover:border-teal-700 hover:bg-teal-50/40 focus-visible:outline-2 focus-visible:outline-teal-700"
      >
        <p className="text-sm font-medium text-teal-700">
          {doctor.specialty.name}
        </p>
        <div className="mt-1 flex items-start justify-between gap-3">
          <h2 className="text-lg font-semibold">
            Dr {doctor.firstName} {doctor.lastName}
          </h2>
          <span className="shrink-0 rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-medium text-teal-800">
            Vérifié
          </span>
        </div>
        <p className="mt-1 text-sm text-slate-600">
          {doctor.city.name}
          {doctor.clinicAddress && ` · ${doctor.clinicAddress}`}
        </p>
      </Link>
    </li>
  );
}
```

- [ ] **Step 3: Lint**

Run: `npm run lint -w web`
Expected: no errors.

- [ ] **Step 4: Commit**

```bash
git add apps/web/src/app/doctors/search-form.tsx apps/web/src/app/doctors/doctor-card.tsx
git commit -m "feat(search): add search form and doctor card"
```

---

### Task 5: Search page, loading and error states

**Files:**
- Create: `apps/web/src/app/doctors/page.tsx`, `apps/web/src/app/doctors/loading.tsx`, `apps/web/src/app/doctors/error.tsx`

- [ ] **Step 1: The page**

`apps/web/src/app/doctors/page.tsx`:

```tsx
import type { Metadata } from "next";
import Link from "next/link";
import { api } from "@/lib/api";
import type { City, DoctorSearchResult, Specialty } from "@/lib/types";
import { DoctorCard } from "./doctor-card";
import { SearchForm } from "./search-form";
import { readFilters, toQueryString } from "./search-params";

export const metadata: Metadata = { title: "Trouver un médecin | CareLink" };

function countText(total: number) {
  if (total === 0) return "Aucun médecin trouvé";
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
      <h1 className="text-3xl font-semibold tracking-tight">
        Trouver un médecin
      </h1>
      <SearchForm filters={filters} specialties={specialties} cities={cities} />

      <p aria-live="polite" className="mt-8 font-medium">
        {countText(result.total)}
      </p>

      {result.items.length > 0 ? (
        <ul className="mt-3 space-y-3">
          {result.items.map((doctor) => (
            <DoctorCard key={doctor.id} doctor={doctor} />
          ))}
        </ul>
      ) : result.total > 0 ? (
        // A link to a page after the last one.
        <p className="mt-3 text-slate-700">
          Cette page n’existe pas.{" "}
          <Link href={pageLink(1)} className="font-medium text-teal-700 underline">
            Revenir à la première page
          </Link>
        </p>
      ) : (
        <p className="mt-3 text-slate-700">
          Aucun médecin ne correspond à votre recherche.{" "}
          <Link href="/doctors" className="font-medium text-teal-700 underline">
            Effacer les filtres
          </Link>
        </p>
      )}

      {pageCount > 1 && result.items.length > 0 && (
        <nav
          aria-label="Pages de résultats"
          className="mt-8 flex items-center justify-between text-sm"
        >
          {filters.page > 1 ? (
            <Link href={pageLink(filters.page - 1)} className="text-teal-700 underline">
              ← Précédent
            </Link>
          ) : (
            <span />
          )}
          <span>
            Page {filters.page} sur {pageCount}
          </span>
          {filters.page < pageCount ? (
            <Link href={pageLink(filters.page + 1)} className="text-teal-700 underline">
              Suivant →
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </>
  );
}
```

- [ ] **Step 2: Loading and error**

`apps/web/src/app/doctors/loading.tsx`:

```tsx
export default function Loading() {
  return <p role="status">Recherche en cours…</p>;
}
```

`apps/web/src/app/doctors/error.tsx`:

```tsx
"use client";

export default function SearchError({ retry }: { retry: () => void }) {
  return (
    <div role="alert">
      <h1 className="text-2xl font-semibold">La recherche ne répond pas</h1>
      <p className="mt-2 text-slate-700">
        Le service ne répond pas. Réessayez dans un instant.
      </p>
      <button
        onClick={() => retry()}
        className="mt-5 rounded-lg bg-teal-700 px-4 py-2.5 font-medium text-white hover:bg-teal-800"
      >
        Réessayer
      </button>
    </div>
  );
}
```

- [ ] **Step 3: Build and lint**

Run: `npm run build && npm run lint`
Expected: both apps build (the route list includes `/doctors`), no lint errors.

- [ ] **Step 4: Commit**

```bash
git checkout -- apps/api/tsconfig.build.tsbuildinfo
git add apps/web/src/app/doctors/page.tsx apps/web/src/app/doctors/loading.tsx apps/web/src/app/doctors/error.tsx
git commit -m "feat(search): add doctor search page"
```

---

### Task 6: Manual check in the browser

- [x] **Step 1:** Run `npm run dev:api` and `npm run dev:web` in the background. Wait until `http://localhost:4000/api` and `http://localhost:3000` answer.
- [ ] **Step 2:** At http://localhost:3000/doctors, check each of these and note the result:
  1. No filters: 4 doctors (Nizar, Karim, Leila, Amira in that order), no Rania, "4 médecins trouvés".
  2. Name "amira": only Amira. "AMIRA trab": only Amira. "amira gharbi": the empty message with "Effacer les filtres".
  3. Spécialité "Cardiologie": only Karim. Ville "Sfax" (under "Gouvernorat de Sfax"): only Nizar.
  4. Cardiologie + Sfax: empty message.
  5. After a search, the fields still show the chosen values, and the URL has them (e.g. `/doctors?q=amira&specialtyId=&cityId=`).
  6. "Effacer" clears everything.
  7. A card opens the doctor's public profile; the back button returns to the same search.
  8. `/doctors?page=abc&cityId=xyz` shows all doctors (bad values ignored), not an error.
  9. `/doctors?page=5`: "Cette page n’existe pas" with a link back.
  10. With the API stopped: "La recherche ne répond pas" and "Réessayer" (works again after restarting the API).
- [ ] **Step 3:** Stop the dev servers you started (by their process, not other programs).

---

### Task 7: Documentation

**Files:**
- Modify: `documentation/03-functional-requirements.md`, `documentation/09-api-specification.md`, `documentation/11-ui-ux.md`, `documentation/13-decision-log.md`

- [ ] **Step 1: Requirements.** Append to `documentation/03-functional-requirements.md`:

```markdown

## Doctor search

| # | Requirement |
|---|---|
| DS-1 | Anyone can search doctors without logging in, by name, specialty and city, alone or combined. |
| DS-2 | Only verified doctors with an active account appear, the same rule as the public profile (DP-2, DP-7). |
| DS-3 | Every word typed must appear in the doctor's first or last name. Upper and lower case count as the same; `%` and `_` are ordinary characters. |
| DS-4 | Results are sorted by last name, 20 per page, and show the public profile fields only (DP-6). |
| DS-5 | The filters are in the page address, so a search can be shared, bookmarked and reached with the back button. |
| DS-6 | A wrong value in the address (for example `page=abc`) is ignored instead of showing an error. |
```

- [ ] **Step 2: API.** In `documentation/09-api-specification.md`, add this section after the "Doctor profiles" section (at the end of the file):

```markdown

## Doctor search

`GET /doctors?q=&specialtyId=&cityId=&page=`. Anyone, no login.

| Parameter | Rule |
|---|---|
| `q` | Optional, at most 100 characters and 5 words. Each word must be in the first or last name (case ignored) |
| `specialtyId`, `cityId` | Optional whole numbers (digits only, up to 2147483647). An id that doesn't exist gives no results |
| `page` | Optional, from 1 to 1000 (default 1). 20 results per page |

An empty value (`?cityId=`) means "no filter". Unknown parameters are refused.

**Answer:** `{ items, total, page, pageSize }`. Each item has the public profile fields: `id`, `firstName`, `lastName`, `bio`, `clinicAddress`, `specialty`, `city`. Sorted by last name, then first name.

| Error | When |
|---|---|
| 400 | `page` or an id is not a whole number in range, more than 5 words, more than 100 characters, a NUL character in `q`, or an unknown parameter |
```

- [ ] **Step 3: UI.** Append to `documentation/11-ui-ux.md`:

```markdown

## Doctor search

| Screen | Path | States |
|---|---|---|
| Find a doctor | `/doctors` | Loading, results (with paging when more than 20), no results (with "Effacer les filtres"), page after the last one, service down (with retry) |

A GET form with the filters in the address: name, specialty, and city grouped by governorate. Each result card opens the public profile. It works without JavaScript.
```

- [ ] **Step 4: Decisions.** Append these rows to the table in `documentation/13-decision-log.md`:

```markdown
| 2026-12-16 | Doctor search page in French | Same language as the profile pages it links to; specialty names are French |
| 2026-12-16 | Search by city, the dropdown grouped by governorate | Matches the MVP wording; the grouping shows the governorate without a second filter |
| 2026-12-16 | Every word must be in the first or last name; accents not ignored | No schema change; accent-insensitive search would need the `unaccent` extension |
| 2026-12-16 | Search page rendered on the server, filters in the URL | Shareable links, back button, works without JavaScript |
| 2026-12-16 | We escape `%` and `_` before Prisma's `contains` | Prisma 7 passes them to LIKE as wildcards (checked); otherwise `%` would list everyone |
```

- [ ] **Step 5: Commit**

```bash
git add documentation/03-functional-requirements.md documentation/09-api-specification.md documentation/11-ui-ux.md documentation/13-decision-log.md
git commit -m "docs: document doctor search requirements, endpoint, page and decisions"
```

---

### Task 8: Links from the home page and header (only after PR #5 is merged)

Check first: `gh pr view 5 --json state -q .state`. If it is not `MERGED`, skip this task and go to Task 9; note in the PR that the links follow in a small follow-up.

**Files:**
- Modify: `apps/web/src/app/page.tsx`, `apps/web/src/components/site-header.tsx` (both come from `feature/auth`)

- [ ] **Step 1: Bring in `main`**

```bash
git checkout main && git pull && git checkout feature/doctor-search && git merge main
```

Conflicts are possible in `documentation/09-api-specification.md`, `documentation/13-decision-log.md` and `apps/web/src/lib/types.ts`: keep both sides (auth sections and rows, then search sections and rows; auth types, doctor types, then `DoctorSearchResult`).

Then: `npm install`.

- [ ] **Step 2: Home page.** In `apps/web/src/app/page.tsx`, make the search the first button. Replace the `<div className="flex gap-3">` block's first `<Link>` (`href="/register"`) so that the block starts with:

```tsx
      <div className="flex gap-3">
        <Link
          href="/doctors"
          className="rounded-lg bg-teal-700 px-4 py-2 font-medium text-white hover:bg-teal-800"
        >
          Trouver un médecin
        </Link>
        <Link
          href="/register"
          className="rounded-lg border border-zinc-300 px-4 py-2 font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
        >
          Create an account
        </Link>
```

(The "Log in" link after it stays as it is.)

- [ ] **Step 3: Header.** In `apps/web/src/components/site-header.tsx`, add the search link as the first child of `<div className="flex items-center gap-4 text-sm">`:

```tsx
            <Link href="/doctors" className="hover:underline">
              Trouver un médecin
            </Link>
```

- [ ] **Step 4: Check and commit**

Run: `npm run build && npm test && npm run lint && npm run test:e2e -w api`
Expected: all pass. Open http://localhost:3000 with both dev servers running: the home button and the header link open `/doctors`. Stop the servers you started.

```bash
git checkout -- apps/api/tsconfig.build.tsbuildinfo
git add apps/web/src/app/page.tsx apps/web/src/components/site-header.tsx
git commit -m "feat(search): link the doctor search from the home page and header"
```

---

### Task 9: Handoff and pull request

**Files:**
- Modify: `CLAUDE.md`

- [ ] **Step 1: CLAUDE.md**
  - Plan table: `feature/doctor-search` → `in review`.
  - NEXT TASKS, Youssef: 1. wait for Oumayma's review of the doctor-search PR and fix what she asks; 2. then `feature/booking` (day 4), which needs her `feature/availability`.
  - NEXT TASKS, Oumayma: add "Review and merge the `feature/doctor-search` PR. It adds a `@Get()` route and a `searchDoctors()` method to your `doctors` controller and service, reusing `publicFields` and `flatten()`."
  - Blockers / requests, add: "**For `feature/availability` (Oumayma):** when free slots exist, the search could show each doctor's next free slot. Tell Youssef the function name once it's there." and, if Task 8 was skipped: "**Youssef:** add the 'Trouver un médecin' links to the home page and header after PR #5 is merged."
  - Session log (newest first): date, Youssef, `feature/doctor-search`, what was done, where stopped, next step.

- [ ] **Step 2: Final checks**

Run: `npm run build && npm test && npm run lint && npm run test:e2e -w api`
Expected: everything passes.

- [ ] **Step 3: Commit**

```bash
git checkout -- apps/api/tsconfig.build.tsbuildinfo
git add CLAUDE.md
git commit -m "docs: update CLAUDE.md for doctor search handoff"
```

- [ ] **Step 4: Push and open the PR (ask Youssef first)**

```bash
git push -u origin feature/doctor-search
gh pr create --base main --head feature/doctor-search --title "feat: doctor search (name, specialty, city)" --body-file <filled PR template> --reviewer oumaymabentaher
```

Fill `.github/pull_request_template.md`. Mention the small changes to her `doctors.controller.ts` and `doctors.service.ts`. End the body with `🤖 Generated with [Claude Code](https://claude.com/claude-code)`.
