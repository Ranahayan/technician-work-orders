import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';

import {
  ATTACHMENT_IMAGE_TYPES,
  ATTACHMENT_MAX_COUNT,
  ATTACHMENT_MAX_FILE_SIZE,
  ATTACHMENT_TYPES,
  isAllowedAttachmentType,
} from '@/lib/attachment-limits';

/**
 * File storage for attachments (uploads bonus). Server-only.
 *
 * Files live OUTSIDE `public/` (in `data/uploads/<orderId>/`) and are served
 * through a Route Handler, so we control the response headers:
 *  - only a small allowlist of types is accepted (no SVG → no stored-XSS);
 *  - on-disk names are server-generated (client input never touches the path);
 *  - reads/deletes are `basename`-guarded against traversal.
 *
 * Limits and allowed types come from `@/lib/attachment-limits` (shared with the
 * client) and are re-exported here for the route handlers.
 */

export const MAX_FILE_SIZE = ATTACHMENT_MAX_FILE_SIZE;
export const MAX_ATTACHMENTS = ATTACHMENT_MAX_COUNT;
export const IMAGE_TYPES = ATTACHMENT_IMAGE_TYPES;
export const isAllowedType = isAllowedAttachmentType;

function uploadsDir(): string {
  return process.env.UPLOADS_DIR
    ? path.resolve(process.env.UPLOADS_DIR)
    : path.join(process.cwd(), 'data', 'uploads');
}

function orderDir(orderId: string): string {
  // orderId comes from the URL; strip anything that isn't uuid-safe.
  const safe = orderId.replace(/[^a-zA-Z0-9-]/g, '');
  return path.join(uploadsDir(), safe);
}

/** Reduce a client filename to a safe, display-only basename. */
export function sanitizeFilename(name: string): string {
  const base = name.split(/[/\\]/).pop() ?? 'file';
  const cleaned = base.replace(/[^\w.\- ]+/g, '_').trim().slice(0, 120);
  return cleaned || 'file';
}

/** Persist an uploaded file, returning its server-generated stored name. */
export async function saveFile(orderId: string, file: File): Promise<string> {
  const extension = ATTACHMENT_TYPES[file.type];
  const storedName = `${randomUUID()}.${extension}`;
  const dir = orderDir(orderId);
  await mkdir(dir, { recursive: true });
  const bytes = Buffer.from(await file.arrayBuffer());
  await writeFile(path.join(dir, storedName), bytes);
  return storedName;
}

/** Read a stored file's bytes, or null if missing. `basename` guards traversal. */
export async function readStoredFile(orderId: string, storedName: string): Promise<Buffer | null> {
  try {
    return await readFile(path.join(orderDir(orderId), path.basename(storedName)));
  } catch {
    return null;
  }
}

export async function deleteStoredFile(orderId: string, storedName: string): Promise<void> {
  await rm(path.join(orderDir(orderId), path.basename(storedName)), { force: true });
}

/** Remove all uploaded files for an order (called when the order is deleted). */
export async function deleteOrderUploads(orderId: string): Promise<void> {
  await rm(orderDir(orderId), { recursive: true, force: true });
}
