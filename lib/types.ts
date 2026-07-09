import type { Priority, Status } from '@/lib/constants';

// Re-export the domain unions so `@/lib/types` is a one-stop type barrel.
export type { Priority, Status };

/**
 * A work order as persisted in the JSON store.
 *
 * Mirrors the task's reference type, plus a documented `createdAt` extension
 * used for stable list ordering (since `updatedAt` changes on every edit).
 *
 * `id`, `createdAt`, and `updatedAt` are always assigned by the server and are
 * never trusted from client input. `attachments` is intentionally NOT part of
 * the core type — it is added by the uploads bonus (kept self-contained so the
 * core stays faithful to the reference type and the bonus is drop-able).
 */
export type WorkOrder = {
  id: string; // uuid
  title: string; // 2–80 chars
  description: string; // up to ~2,000 chars
  priority: Priority;
  status: Status;
  createdAt: string; // ISO 8601
  updatedAt: string; // ISO 8601
  attachments?: Attachment[]; // uploads bonus
};

/** A file attached to a work order (uploads bonus). */
export type Attachment = {
  id: string;
  filename: string; // sanitized original name, for display
  storedName: string; // server-generated name on disk (never client-controlled)
  contentType: string;
  size: number; // bytes
};
