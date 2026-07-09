import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { cache } from 'react';

import { ATTACHMENT_MAX_COUNT } from '@/lib/attachment-limits';
import { DEFAULT_STATUS, PRIORITIES, STATUSES, type Status } from '@/lib/constants';
import type { CreateWorkOrderInput, UpdateWorkOrderInput } from '@/lib/schema';
import type { Attachment, WorkOrder } from '@/lib/types';

/**
 * File-based data module — the single gateway to the JSON store.
 *
 * Server-only by design (uses `node:fs`); importing it from a Client Component
 * fails at build time because `node:fs` can't be bundled for the browser.
 *
 * Reliability under the "no DB" constraint:
 *  - the store path comes from WORK_ORDERS_FILE (default `data/work-orders.json`),
 *    so tests and E2E can point at a throwaway file;
 *  - a missing file reads as an empty list (never throws on first read);
 *  - every mutation runs as a serialized read-modify-write transaction, and the
 *    file is written atomically (temp file in the SAME dir + rename) so a crash
 *    mid-write can't corrupt or truncate the store.
 *
 * Limitation: serialization is in-process only. On a multi-instance/serverless
 * host with a shared or ephemeral filesystem this is not durable — it targets
 * local development and single-process (`next start`) use, as documented.
 */

export const SORT_KEYS = ['createdAt', 'updatedAt', 'title', 'priority', 'status'] as const;
export type SortKey = (typeof SORT_KEYS)[number];
export type SortDir = 'asc' | 'desc';

export function isSortKey(value: unknown): value is SortKey {
  return typeof value === 'string' && (SORT_KEYS as readonly string[]).includes(value);
}

export type WorkOrderFilter = {
  status?: Status;
  q?: string;
  sort?: SortKey;
  dir?: SortDir;
};

function storePath(): string {
  const configured = process.env.WORK_ORDERS_FILE;
  return configured
    ? path.resolve(configured)
    : path.join(process.cwd(), 'data', 'work-orders.json');
}

async function readAll(): Promise<WorkOrder[]> {
  const file = storePath();
  try {
    const raw = await readFile(file, 'utf8');
    if (raw.trim() === '') return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as WorkOrder[]) : [];
  } catch (error) {
    // Missing file is expected (fresh install / before seed) → empty list.
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return [];
    // Corrupt JSON or unexpected IO errors should surface, not be hidden.
    throw error;
  }
}

let tmpCounter = 0;

async function atomicWrite(orders: WorkOrder[]): Promise<void> {
  const file = storePath();
  const dir = path.dirname(file);
  await mkdir(dir, { recursive: true });
  // Temp file lives in the SAME directory so the rename is atomic (same volume).
  const tmp = path.join(dir, `.${path.basename(file)}.${process.pid}.${tmpCounter++}.tmp`);
  await writeFile(tmp, `${JSON.stringify(orders, null, 2)}\n`, 'utf8');
  await rename(tmp, file);
}

// Serializes mutations so concurrent read-modify-write transactions can't
// interleave and lose updates. A failed transaction never poisons the chain.
let chain: Promise<unknown> = Promise.resolve();

function enqueue<T>(task: () => Promise<T>): Promise<T> {
  const result = chain.then(task, task);
  chain = result.then(
    () => {},
    () => {},
  );
  return result;
}

/** Run a read-modify-write transaction under the write lock. */
async function mutate<T>(
  recipe: (orders: WorkOrder[]) => { next: WorkOrder[]; result: T },
): Promise<T> {
  return enqueue(async () => {
    const orders = await readAll();
    const { next, result } = recipe(orders);
    if (next !== orders) await atomicWrite(next);
    return result;
  });
}

/**
 * List work orders, filtered by status and/or title query and sorted. Sort
 * defaults to newest first (createdAt desc); priority/status sort by their
 * domain order (Low→High, Open→Done), not alphabetically. Ties break by id.
 */
export async function list(filter: WorkOrderFilter = {}): Promise<WorkOrder[]> {
  const orders = await readAll();
  const query = filter.q?.trim().toLowerCase();
  const sort = filter.sort ?? 'createdAt';
  const dir = filter.dir ?? 'desc';

  const compare = (a: WorkOrder, b: WorkOrder): number => {
    switch (sort) {
      case 'title':
        return a.title.localeCompare(b.title);
      case 'priority':
        return PRIORITIES.indexOf(a.priority) - PRIORITIES.indexOf(b.priority);
      case 'status':
        return STATUSES.indexOf(a.status) - STATUSES.indexOf(b.status);
      case 'updatedAt':
        return a.updatedAt.localeCompare(b.updatedAt);
      default:
        return a.createdAt.localeCompare(b.createdAt);
    }
  };

  return orders
    .filter((order) => {
      if (filter.status && order.status !== filter.status) return false;
      if (query && !order.title.toLowerCase().includes(query)) return false;
      return true;
    })
    .sort((a, b) => (dir === 'asc' ? compare(a, b) : -compare(a, b)) || a.id.localeCompare(b.id));
}

/**
 * Fetch a single work order by id, or null if it doesn't exist.
 *
 * Wrapped in React `cache()` so the two reads per request on the detail/edit
 * routes (`generateMetadata` + the page component) share one file read+parse.
 * Next's automatic request memoization only covers `fetch()`; this data source
 * reads the filesystem, so we dedupe explicitly.
 */
export const getById = cache(async (id: string): Promise<WorkOrder | null> => {
  const orders = await readAll();
  return orders.find((order) => order.id === id) ?? null;
});

/** Create a work order (server assigns id, timestamps, and the default status). */
export async function create(input: CreateWorkOrderInput): Promise<WorkOrder> {
  const now = new Date().toISOString();
  const order: WorkOrder = {
    id: randomUUID(),
    title: input.title,
    description: input.description,
    priority: input.priority,
    status: DEFAULT_STATUS,
    createdAt: now,
    updatedAt: now,
  };
  return mutate((orders) => ({ next: [...orders, order], result: order }));
}

/** Update an existing work order; returns the updated record, or null if not found. */
export async function update(id: string, input: UpdateWorkOrderInput): Promise<WorkOrder | null> {
  return mutate((orders) => {
    const index = orders.findIndex((order) => order.id === id);
    if (index === -1) return { next: orders, result: null };
    const updated: WorkOrder = {
      ...orders[index],
      title: input.title,
      description: input.description,
      priority: input.priority,
      status: input.status,
      updatedAt: new Date().toISOString(),
    };
    const next = orders.slice();
    next[index] = updated;
    return { next, result: updated };
  });
}

/** Delete a work order; returns true if a record was removed. */
export async function remove(id: string): Promise<boolean> {
  return mutate((orders) => {
    const next = orders.filter((order) => order.id !== id);
    return next.length === orders.length
      ? { next: orders, result: false }
      : { next, result: true };
  });
}

export type AddAttachmentResult =
  | { ok: true; order: WorkOrder }
  | { ok: false; reason: 'not-found' | 'at-capacity' };

/**
 * Attach a file's metadata to a work order. The count cap is enforced INSIDE the
 * serialized transaction (not just by the caller's pre-check), so concurrent
 * uploads can't race past `ATTACHMENT_MAX_COUNT`. Returns a discriminated result
 * so the caller can distinguish a missing order from a full one and clean up any
 * file it already wrote to disk.
 */
export async function addAttachment(id: string, attachment: Attachment): Promise<AddAttachmentResult> {
  return mutate<AddAttachmentResult>((orders) => {
    const index = orders.findIndex((order) => order.id === id);
    if (index === -1) return { next: orders, result: { ok: false, reason: 'not-found' } };
    const current = orders[index];
    if ((current.attachments?.length ?? 0) >= ATTACHMENT_MAX_COUNT) {
      return { next: orders, result: { ok: false, reason: 'at-capacity' } };
    }
    const updated: WorkOrder = {
      ...current,
      attachments: [...(current.attachments ?? []), attachment],
      updatedAt: new Date().toISOString(),
    };
    const next = orders.slice();
    next[index] = updated;
    return { next, result: { ok: true, order: updated } };
  });
}

/** Remove an attachment's metadata; returns the updated order + the removed record. */
export async function removeAttachment(
  id: string,
  attachmentId: string,
): Promise<{ order: WorkOrder; attachment: Attachment } | null> {
  return mutate((orders) => {
    const index = orders.findIndex((order) => order.id === id);
    if (index === -1) return { next: orders, result: null };
    const current = orders[index];
    const attachment = (current.attachments ?? []).find((item) => item.id === attachmentId);
    if (!attachment) return { next: orders, result: null };
    const updated: WorkOrder = {
      ...current,
      attachments: (current.attachments ?? []).filter((item) => item.id !== attachmentId),
      updatedAt: new Date().toISOString(),
    };
    const next = orders.slice();
    next[index] = updated;
    return { next, result: { order: updated, attachment } };
  });
}

/** Replace the entire store (used by the seed script and tests). */
export async function replaceAll(orders: WorkOrder[]): Promise<void> {
  return enqueue(() => atomicWrite(orders));
}
