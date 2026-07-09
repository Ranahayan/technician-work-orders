# Technician Work Orders

A small, production-flavored app for managing technician work orders — built on the
**Next.js App Router** with **TypeScript** and **Tailwind CSS**, persisted to a
**JSON file** (no database). CRUD runs through Route Handlers; the UI is server-first
with client components only where interaction is needed.

The visual language ("Dispatch / Instrument") treats each work order as a service
ticket — a mono serial, a status "lamp", and a priority "gauge".

## Demo & walkthrough

- 🎥 **Self-presentation video:** https://www.loom.com/share/faca103572df4759abf8a9ec9099d4ca
- 🎬 **Short demo video:** https://www.loom.com/share/ddc600967a504dc58c541b592a41fd87

---

## Features

- **Dispatch-board list** — title, priority, status, and last-updated at a glance
- **Create / edit / delete** with a reusable, validated form
- **Detail view** — full ticket with safely rendered description
- **Filter by status _and_ search by title** (both — see [Decisions](#decisions--trade-offs))
- **Sort** (newest / oldest / updated / title / priority / status) and **paginate** (10 / 20 / 50 per page) — URL-driven
- **Server-side validation** (Zod) with field-level errors
- **Light + dark** theme, responsive, keyboard-accessible
- **Attach images / PDFs** to a work order — stored off `public/`, served via a Route
  Handler with type/size limits (bonus)

## Tech stack

Next.js 16 (App Router) · React 19 · TypeScript (strict) · Tailwind CSS 4 · Zod 4 ·
Vitest + Testing Library · Playwright · pnpm

## Prerequisites

- **Node.js** 20.11+ (developed on 22)
- **pnpm** — enable via Corepack: `corepack enable pnpm`

## Quick start

```bash
pnpm install
pnpm seed      # writes 64 sample work orders to data/work-orders.json
pnpm dev       # http://localhost:3000
```

## Scripts

| Script | Purpose |
| --- | --- |
| `pnpm dev` | Start the dev server |
| `pnpm build` / `pnpm start` | Production build / serve |
| `pnpm seed` | (Re)seed `data/work-orders.json` with sample data |
| `pnpm test` | Unit + component tests (Vitest) |
| `pnpm test:e2e` | End-to-end happy path (Playwright) |
| `pnpm typecheck` | `tsc --noEmit` |
| `pnpm lint` | ESLint |

## Testing

- **Unit + component** — `pnpm test`
  - `tests/data.test.ts`: the data module — create→list, composed status+title
    filtering, update (restamps `updatedAt`, keeps `id`/`createdAt`), remove — each
    against an isolated temp store.
  - `tests/work-order-form.test.tsx`: the form shows a field error on invalid submit
    and `POST`s + navigates on a valid one (fetch + router mocked).
- **E2E** — `pnpm test:e2e` (first run: `pnpm exec playwright install chromium`)
  - One happy path: **create → list → detail → edit → list**. Playwright boots its own
    server against an **isolated, reset-to-empty** store, so it never touches dev data.

## Data & persistence

- File-based JSON at **`data/work-orders.json`**. The path is overridable via the
  **`WORK_ORDERS_FILE`** env var (used to isolate tests/E2E).
- Writes are **atomic** (temp file in the same directory + `rename`) and **serialized**
  through an in-process queue, so concurrent writes can't corrupt or truncate the file
  or lose updates.
- A **missing file reads as an empty list** (never throws on first run).
- `data/` is gitignored; run `pnpm seed` to (re)populate.

## API

Node runtime, always dynamic (never cached).

| Method | Path | Notes |
| --- | --- | --- |
| `GET` | `/api/work-orders?status=&q=&sort=&dir=` | Status filter, title search, and sort, composed |
| `POST` | `/api/work-orders` | Create → `201`, or `400 { errors }` |
| `GET` | `/api/work-orders/:id` | `200` or `404` |
| `PUT` | `/api/work-orders/:id` | Update → `200`/`404`, or `400 { errors }` |
| `DELETE` | `/api/work-orders/:id` | `204` or `404`; also deletes the order's files |
| `POST` | `/api/work-orders/:id/attachments` | Upload file(s), multipart — bonus |
| `GET` / `DELETE` | `/api/work-orders/:id/attachments/:attId` | Serve / remove a file — bonus |

```ts
type WorkOrder = {
  id: string;            // uuid
  title: string;         // 2–80 chars
  description: string;   // up to ~2,000 chars
  priority: 'Low' | 'Medium' | 'High';
  status: 'Open' | 'In Progress' | 'Done';
  createdAt: string;     // ISO (extension — see Decisions)
  updatedAt: string;     // ISO
  attachments?: Attachment[]; // bonus (uploads)
};
```

## Architecture

- **Server Components** (`app/page.tsx`, detail) read the data module **directly** — no
  self-fetch of our own API during render.
- **Client Components** (form, filter bar, delete button) call the **Route Handlers**;
  after a mutation they navigate, and `force-dynamic` makes the target refetch fresh.
- **Route Handlers own all mutations** and validate with Zod.
- The domain is one source of truth: `lib/constants.ts` (enums) → `lib/schema.ts` (Zod,
  inferred types) → `lib/data.ts` (persistence). `list({ status, q, sort, dir })` is the
  single place filtering and sorting live, shared by the list page and the API.

```
app/            layout, list page, /work-orders/{new,[id],[id]/edit}, /api/work-orders/*
components/     work-order-list, work-order-form, filter-bar, delete-button, badges, ui/*
lib/            constants, types, schema (zod), data (file store), i18n, format
scripts/        seed.ts
tests/          Vitest        e2e/  Playwright
```

## Decisions & trade-offs

- **Filter _and_ search (both).** The brief said pick one; both compose cheaply in a
  single `list({ status, q })` and the reference API already lists `status` and `q`, so
  implementing both is the stronger UX at near-zero cost. Documented as a deliberate choice.
- **Cache: pages are `force-dynamic`.** The store is a mutable file, so caching would
  serve stale reads. Data pages opt out of static/route caching and re-read on each
  request; client navigations refetch automatically (no manual `router.refresh()` needed).
  Trade-off: we forgo static/ISR caching in exchange for always-correct reads — the right
  call for a small, frequently-mutated file store.
- **Persistence is single-process.** Atomic + serialized writes make it safe for local dev
  and single-instance `next start`. It is **not durable on serverless / multi-instance**
  hosts (read-only or ephemeral FS, no cross-instance locking) — that's the accepted cost
  of "no DB."
- **`createdAt` extension.** Added beyond the reference type so list ordering is stable
  (`updatedAt` churns on every edit). Sort is `createdAt` desc.
- **Concurrency: last-write-wins.** `PUT` replaces the editable fields; no optimistic
  locking. Reasonable for the scope; noted rather than hidden.
- **Validation is shared.** The same Zod schema runs on the client (instant feedback) and
  the server (authoritative). `status` is server-assigned on create and editable on update;
  `description` is optional.
- **Attachments (bonus).** Files are stored under `data/uploads/<id>/` (outside `public/`)
  and served through a Route Handler so the response is controlled: a type allowlist (**no
  SVG → no stored-XSS**), `Content-Disposition: attachment` for non-images, `nosniff`,
  server-generated on-disk names, traversal-guarded reads, and per-file size/count limits.
  Extends the reference type with an optional `attachments[]`.

## Performance notes

- **`force-dynamic` is a correctness choice, not a perf regression here** — each render is
  a fast local file read, not a network round-trip.
- **Minimal client JS.** Only the form, filter bar, and delete button are client
  components; everything else is server-rendered.
- **Fonts** are self-hosted and preloaded via `next/font` (`font-display: swap`), with a
  small set of weights — no external font requests, no layout shift.
- **Debounced search** avoids a navigation per keystroke.
- **Server-side sort + pagination.** The list page slices to the chosen page size (10 / 20 /
  50, default 10) per request and sorting happens in the data module, so the client never
  holds or renders the full dataset — the payload stays flat as the store grows.
- **No list virtualization** — with server-side pagination each page is already bounded to
  at most 50 rows, so virtualization would add complexity for no gain at this scale.

## Accessibility

Skip link → focusable `main`; a visible focus ring everywhere; `aria-live` results count;
labeled fields with `aria-invalid` + `role="alert"` errors and focus-moved-to-first-error;
semantic landmarks/headings; `prefers-reduced-motion` and `theme-color` respected; fully
keyboard-operable. Audited against the
[Web Interface Guidelines](https://github.com/vercel-labs/web-interface-guidelines).

## Non-goals

No database, authentication/RBAC, analytics, or real-time. See `PLAN.md` for the full plan
and review notes.
