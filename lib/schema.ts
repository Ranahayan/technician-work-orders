import { z } from 'zod';

import {
  DESCRIPTION_MAX_LENGTH,
  PRIORITIES,
  STATUSES,
  TITLE_MAX_LENGTH,
  TITLE_MIN_LENGTH,
} from '@/lib/constants';

// Reusable field validators, kept DRY across the create and update schemas.
const title = z
  .string()
  .trim()
  .min(TITLE_MIN_LENGTH, `Title must be at least ${TITLE_MIN_LENGTH} characters.`)
  .max(TITLE_MAX_LENGTH, `Title must be at most ${TITLE_MAX_LENGTH} characters.`);

// Description is optional (no minimum in the spec); empty string is allowed.
const description = z
  .string()
  .trim()
  .max(DESCRIPTION_MAX_LENGTH, `Description must be at most ${DESCRIPTION_MAX_LENGTH} characters.`)
  .default('');

const priority = z.enum(PRIORITIES);
const status = z.enum(STATUSES);

/**
 * Create payload — mirrors the create form (title, description, priority).
 * `status` is deliberately NOT accepted from the client; the server sets it to
 * the default ("Open"). Unknown keys (id, timestamps, status) are stripped.
 */
export const createWorkOrderSchema = z.object({
  title,
  description,
  priority,
});

/**
 * Update payload (PUT) — the full set of client-editable fields, now including
 * `status` (edit is where a work order moves Open → In Progress → Done).
 */
export const updateWorkOrderSchema = z.object({
  title,
  description,
  priority,
  status,
});

export type CreateWorkOrderInput = z.infer<typeof createWorkOrderSchema>;
export type UpdateWorkOrderInput = z.infer<typeof updateWorkOrderSchema>;

/** Flat map of the first error message per field — the shape the form renders. */
export type FieldErrors = Record<string, string>;

/**
 * Reduce a ZodError to one message per field. We read `error.issues` directly
 * (stable across Zod versions) rather than `flatten()`/`flattenError()`.
 */
function toFieldErrors(error: z.ZodError): FieldErrors {
  const errors: FieldErrors = {};
  for (const issue of error.issues) {
    const field = issue.path[0];
    if (typeof field === 'string' && !(field in errors)) {
      errors[field] = issue.message;
    }
  }
  return errors;
}

export type ParseResult<T> =
  | { success: true; data: T }
  | { success: false; errors: FieldErrors };

/** Validate a create payload, returning typed data or field-level errors. */
export function parseCreateWorkOrder(input: unknown): ParseResult<CreateWorkOrderInput> {
  const result = createWorkOrderSchema.safeParse(input);
  return result.success
    ? { success: true, data: result.data }
    : { success: false, errors: toFieldErrors(result.error) };
}

/** Validate an update payload, returning typed data or field-level errors. */
export function parseUpdateWorkOrder(input: unknown): ParseResult<UpdateWorkOrderInput> {
  const result = updateWorkOrderSchema.safeParse(input);
  return result.success
    ? { success: true, data: result.data }
    : { success: false, errors: toFieldErrors(result.error) };
}
