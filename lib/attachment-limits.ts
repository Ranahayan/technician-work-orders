/**
 * Attachment limits and allowed types. No Node imports here, so this is safe to
 * import from both client components and server code — a single source of truth.
 */

export const ATTACHMENT_MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB
export const ATTACHMENT_MAX_COUNT = 5;

/** Allowed content types mapped to their stored file extension. */
export const ATTACHMENT_TYPES: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/gif': 'gif',
  'image/webp': 'webp',
  'application/pdf': 'pdf',
};

export const ATTACHMENT_IMAGE_TYPES = new Set(['image/png', 'image/jpeg', 'image/gif', 'image/webp']);

/** Value for a file input's `accept` attribute. */
export const ATTACHMENT_ACCEPT = Object.keys(ATTACHMENT_TYPES).join(',');

export function isAllowedAttachmentType(type: string): boolean {
  return type in ATTACHMENT_TYPES;
}
