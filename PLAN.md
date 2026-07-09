# Technician Work Orders — Implementation Plan (v2, reviewed)

> A lean Next.js (App Router) + TypeScript CRUD app for managing work orders,
> persisted to a JSON file (no database). This is the plan of record after two
> independent reviews (self-review + independent red-team).
>
> **Working agreement:** we proceed **one step at a time** — each step is completed,
> its output reviewed together, and only then do we move to the next.

---

## 1. Goal & grading focus

| Criteria | Weight | What we optimize for |
|---|---:|---|
| Architecture & Code Quality | 30% | Clean server/client boundaries, tidy typed modules |
| Correctness | 25% | CRUD works end‑to‑end; persistence reliable; validation enforced |
| UX & Accessibility | 15% | Responsive, keyboard‑friendly, clear messages |
| Testing | 15% | Right‑sized, reliable tests on the core path |
| Documentation & Judgment | 15% | Crisp README; explicit trade‑offs |

**Guiding principle from the review:** the core (Architecture + Correctness = **55%**)
is built and de‑risked **first**; optional bonuses come **last** and are drop‑able.

---

## 2. Locked decisions

| Decision | Choice | Rationale |
|---|---|---|
| Package manager | **pnpm** (via corepack) | Task's primary examples; Vercel idiom |
| Story #5 | **Both** status filter **and** title search | Compose in one `list()`; API reference lists both `status` & `q`; documented |
| Testing | **Vitest + Testing Library** *and* **Playwright E2E** | Full coverage of the 15% |
| Bonuses | a11y touches, README perf note, minimal i18n — **plus uploads LAST & drop‑able** | Uploads is a task non‑goal ("bonus only if time remains"); kept but sequenced last |
| Step order | **Core‑first, bonuses‑last** | Locks the 55% core early; first running page by step 8 |
| Uploads storage | **Served via a Route Handler from `data/uploads/`** (not runtime‑written `public/`) | `public/` writes aren't served outside `next dev`; handler lets us enforce safe headers |
| `createdAt` | **Keep** (documented extension) | Deterministic ordering (`updatedAt` churns on edits); stabler tests |

---

## 3. Tech stack

- **Next.js 16.2.10** (App Router, Turbopack) · **React 19.2** · **TypeScript 5** (strict)
- **Tailwind CSS 4** (CSS-first config) · **Zod v4** (validation) · **pnpm 11.10** · **Node 22.15**
- Tests: **Vitest** + `@vitejs/plugin-react` + `vite-tsconfig-paths` + `jsdom` + `@testing-library/{react,user-event,jest-dom}`; **Playwright**
- TS runner for the seed: **tsx**. Path alias `@/*` → `./*`.

---

## 4. Data model

```ts
// Core type (reference type + a documented `createdAt` extension):
export type WorkOrder = {
  id: string;            // uuid (crypto.randomUUID())
  title: string;         // 2–80 chars
  description: string;   // up to ~2,000 chars
  priority: 'Low' | 'Medium' | 'High';
  status: 'Open' | 'In Progress' | 'Done';
  createdAt: string;     // ISO — extension, for stable ordering
  updatedAt: string;     // ISO
};

// Added ONLY in the final bonus step (kept out of the core type so the core
// stays faithful to the reference and the bonus is self-contained/drop-able):
export type Attachment = {
  id: string;
  filename: string;      // sanitized original name (display only)
  storedName: string;    // server-generated name on disk (no client input in path)
  contentType: string;
  size: number;          // bytes
};
// WorkOrder.attachments?: Attachment[]   // (bonus, step 17)
```

- **Server-assigned, never trusted from client:** `id`, `createdAt`, `updatedAt`.
- **Validation (Zod v4):** `title` 2–80, `description` ≤ 2000, `priority`/`status` enums;
  `status` defaults to `Open` on create. Field errors extracted via v4 API
  (`z.flattenError` / `treeifyError`) → `{ errors: { <field>: <message> } }`.
- **List ordering:** by `createdAt` desc (stable), not `updatedAt`.

---

## 5. API design (Route Handlers, **Node runtime**)

All fs-touching handlers/pages run on the Node runtime (never `runtime='edge'`).
Dynamic `params`/`searchParams` are **Promises** in Next 16 and are always `await`ed.

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/api/work-orders?status=&q=` | List; status filter **and** title search, both via `data.list()` |
| `POST` | `/api/work-orders` | Create → 201, or 400 `{errors}` |
| `GET` | `/api/work-orders/:id` | Fetch one → 200 or 404 |
| `PUT` | `/api/work-orders/:id` | Update; `id` from URL only, full-object schema, **last-write-wins** (documented); restamps `updatedAt` |
| `DELETE` | `/api/work-orders/:id` | Delete → 204/200, or 404 |
| `POST` | `/api/work-orders/:id/attachments` | **(bonus)** multipart upload; size/count/MIME limits |
| `GET` | `/api/work-orders/:id/attachments/:attId` | **(bonus)** stream file w/ safe headers |
| `DELETE` | `/api/work-orders/:id/attachments/:attId` | **(bonus)** remove attachment |

**Error shapes:** `400 → {"errors":{"title":"…"}}` · `404 → {"error":"Work order not found"}`.

---

## 6. Architecture principles

1. **Route Handlers own mutations.** Client forms `fetch()` the API (task requires CRUD via
   Route Handlers). **Server Components read `lib/data.ts` directly** for rendering (no SSR
   self-fetch). After a mutation the client calls `router.refresh()`.
2. **Async App Router (Next 16).** `await params` / `await searchParams` everywhere. The list
   page is dynamic for free (awaits `searchParams`); **detail/edit set
   `export const dynamic = 'force-dynamic'`** so fs reads never bake into the Full Route Cache.
   (`unstable_noStore` is deprecated — not used.)
3. **Single source of truth for filtering.** Status + search logic lives only in
   `data.list({status,q})`; both the page (from `searchParams`) and the GET handler call it.
4. **Safe persistence under "no DB."** `lib/data.ts`:
   - path from `WORK_ORDERS_FILE` env (default `data/work-orders.json`) — enables test isolation;
   - `mkdir -p` the dir; **missing file → `[]`** (first render / static probe never throws);
   - writes **serialized** through an in-process queue, written **atomically** via a temp file
     **in the same directory** + `rename`.
   - *Documented limitation:* single-process only; not durable on serverless/read-only FS.
5. **Safe rendering.** Description = escaped text + `whitespace-pre-wrap`. No
   `dangerouslySetInnerHTML`. Filenames escaped in JSX and header/URL-encoded in
   `Content-Disposition`/hrefs.
6. **Upload safety (bonus).** Store under `data/uploads/<id>/` with **server-generated** names;
   serve via a GET handler with correct `Content-Type` and **`Content-Disposition: attachment`
   for non-images** (never inline SVG → prevents stored XSS); enforce size/count/MIME limits;
   no client input in filesystem paths (no traversal).
7. **i18n woven in.** A tiny static `en` dict + `t()`; UI uses `t()` from the first component
   (no retrofit). Structured so adding a locale is trivial.
8. **A11y woven in.** label/`id` pairing, `aria-describedby` + `role="alert"` on field errors,
   focus moved to first error (or a success `aria-live` region) on submit, `<th scope>`,
   visible focus rings, full keyboard operation.

---

## 7. Projected directory structure

```
mange_orders/
├── app/
│   ├── layout.tsx                    # app shell, metadata, <html lang>
│   ├── globals.css
│   ├── not-found.tsx                 # 404 boundary
│   ├── page.tsx                      # List (Server) + <FilterBar/>
│   ├── work-orders/
│   │   ├── new/page.tsx              # Create → <WorkOrderForm/>
│   │   └── [id]/
│   │       ├── page.tsx              # Detail (Server, force-dynamic)
│   │       └── edit/page.tsx         # Edit (force-dynamic) → <WorkOrderForm/>
│   └── api/work-orders/
│       ├── route.ts                  # GET (?status,?q) + POST
│       └── [id]/
│           ├── route.ts              # GET / PUT / DELETE
│           └── attachments/…         # (bonus, step 17)
├── components/  work-order-form.tsx · work-order-table.tsx · filter-bar.tsx
│               · delete-button.tsx · badges.tsx
├── lib/         types.ts · constants.ts · schema.ts · data.ts · i18n.ts
├── data/        work-orders.json (gitignored; seed creates) · uploads/ (bonus, gitignored)
├── scripts/     seed.ts
├── tests/       data.test.ts · work-order-form.test.tsx
├── e2e/         work-orders.spec.ts
├── vitest.config.ts · playwright.config.ts · next.config.ts · README.md · PLAN.md
```

---

## 8. Step-by-step plan (17 steps, reordered core-first)

Each step ends with a review checkpoint + a Definition of Done (DoD). "Acc." = acceptance item.

| # | Step | DoD (done when…) | Acc. |
|---|---|---|---|
| **Foundation** ||||
| 1 | **Scaffold + deps + config + git** | All deps installed; `next.config` root pinned (`import.meta.dirname` + `outputFileTracingRoot`); `pnpm build` clean; git initialized + initial commit | base |
| 2 | **Domain layer** | `types.ts`, `constants.ts`, Zod `schema.ts` (create/update, v4 field-error mapping) compile & typecheck | types; validation |
| 3 | **i18n micro-module** | `lib/i18n.ts` (`en` dict + `t()`), ~single file; ready to use in UI | bonus |
| **Core (55%)** ||||
| 4 | **Data module** | env path, `mkdir`, missing→`[]`, atomic same-dir write, `list/get/create/update/remove`; unit-testable | JSON persistence |
| 5 | **Seed script** | `pnpm seed` populates valid sample data (enums, `createdAt`/`updatedAt`) via `tsx` | seed script |
| 6 | **Collection API** | `GET` (?status,?q) + `POST` (201 / 400 `{errors}`); Node runtime | CRUD handlers |
| 7 | **Item API** | `GET`/`PUT`/`DELETE` (404s, id-from-URL, last-write-wins) | CRUD handlers |
| 8 | **List page (Server)** | renders `data.list(searchParams)`: table, badges, empty **and** no-results states — **first end-to-end slice** | list |
| 9 | **Filter/search bar (Client)** | status + debounced search → `router.replace(url,{scroll:false})` | filter + search |
| 10 | **Create page + `<WorkOrderForm/>`** | POST, field-level errors, pending state, focus mgmt, success → redirect+refresh | create |
| 11 | **Detail page (Server)** | `force-dynamic`, `notFound()`, safe rendering, edit/delete actions | detail |
| 12 | **Edit + Delete** | edit reuses form (PUT, `force-dynamic`); delete w/ confirm → redirect+refresh | edit/delete |
| 13 | **Correctness / a11y / UX / cache pass** | keyboard, ARIA, live regions, responsive, focus; `not-found`/`error`/`loading` boundaries; cache verified | UX/a11y; cache note |
| **Tests (15%)** ||||
| 14 | **Vitest unit/component** | data module `create→list` + filters (isolated `WORK_ORDERS_FILE`); form validation component test (fetch mocked) | tests |
| 15 | **Playwright E2E** | `create→detail→edit→list` green against an isolated seeded data file (`webServer`) | tests |
| **Docs** ||||
| 16 | **README + perf note + verify** | README (setup/run/seed/test + all decisions + caveats), perf note; `typecheck`+`lint`+`build` clean; acceptance checklist walked | docs & judgment |
| **Bonus (last, drop-able)** ||||
| 17 | **File/image uploads** | attachments model + upload/serve handlers (security-hardened) + UI; images inline (safe), others download; README security note | bonus |

---

## 9. Testing plan

- **Isolation mechanism:** `lib/data.ts` reads `WORK_ORDERS_FILE`. Vitest sets it to a per-test
  temp file; Playwright's `webServer` launches the app with it pointed at a seeded throwaway file.
  Dev data is never touched.
- **Vitest config:** `@vitejs/plugin-react` + `vite-tsconfig-paths` (so `@/` resolves), `jsdom`
  env, `@testing-library/jest-dom` setup.
- **Unit:** `create()` then `list()` returns it; `list({status})` and `list({q})` filter correctly.
- **Component:** `<WorkOrderForm/>` shows field errors on invalid submit; calls API (mocked) on valid.
- **E2E:** one happy path — create → detail shows it → edit → list reflects the change.

---

## 10. Risks & assumptions register

| Risk / assumption | Mitigation |
|---|---|
| File store not durable on serverless / read-only FS | Documented as local/persistent-FS only; single-process write queue |
| Runtime-written uploads not served on Vercel/`next start` from `public/` | Store in `data/uploads/`, serve via route handler |
| Stored XSS via inline SVG upload | `Content-Disposition: attachment` for non-images; never inline SVG |
| Path traversal via client filename | Server-generated stored names; no client input in paths |
| Stale reads from static optimization | `force-dynamic` on detail/edit; list dynamic via `searchParams` |
| Zod v3→v4 error-API drift | Pin v4; use `flattenError`/`treeifyError` |
| `@/` alias fails in Vitest/seed | `vite-tsconfig-paths`; `tsx` for seed |
| Concurrent edits (lost update) | Documented last-write-wins (out of scope to solve) |
| Cross-device atomic rename | Temp file in the same dir as target |

---

## 11. Acceptance-checklist traceability

- App Router + server components; client only where needed → §6, steps 8–13
- CRUD via Route Handlers → steps 6–7
- List + create + edit + delete + detail → steps 8–12
- Status filter **and** text search; documented → step 9 + README
- File-based JSON + seed → steps 4–5
- Server-side validation (Zod) + safe rendering → steps 2, 6–7, 11
- TS types for components, API payloads, data module → steps 2, 4, throughout
- Tests: unit/component + E2E → steps 14–15
- README (setup/run/seed/test + cache note) → step 16
- **Self-presentation video (≤1 min)** → **your task** (I can't produce it)

---

## 12. Current status

**Core complete — steps 1–17 done** (committed per step on `main`): foundation,
domain, i18n, data module, seed, both API routes, design system + app shell, list,
filter/search, create, detail, edit, delete, a11y/UX pass, Vitest, Playwright E2E,
and this README + final verification. All green: typecheck, lint, `pnpm build`,
7/7 unit/component + 1/1 E2E, prod-server smoke.

**Remaining:** Step 18 — file/image uploads (the optional, drop-able bonus).

## 13. Open notes

- `data/work-orders.json` + `data/uploads/` are **gitignored** (runtime state); seed regenerates.
  Say if you'd prefer a committed seeded snapshot instead.
- Package name is `technician-work-orders` (the directory remains `mange_orders`).
- Default scaffold `page.tsx`/metadata get replaced in steps 8 & 13.
