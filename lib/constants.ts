/**
 * Domain constants — the single source of truth for work-order enums and limits.
 *
 * The `Priority` and `Status` union types are DERIVED from these arrays, so the
 * runtime values and the compile-time types can never drift apart. Add a value
 * to an array and the type updates automatically.
 */

export const PRIORITIES = ['Low', 'Medium', 'High'] as const;
export const STATUSES = ['Open', 'In Progress', 'Done'] as const;

export type Priority = (typeof PRIORITIES)[number];
export type Status = (typeof STATUSES)[number];

/** Field length limits, shared by Zod validation and UI hints. */
export const TITLE_MIN_LENGTH = 2;
export const TITLE_MAX_LENGTH = 80;
export const DESCRIPTION_MAX_LENGTH = 2000;

/** New work orders always start here (task: "default status = Open"). */
export const DEFAULT_STATUS: Status = 'Open';

/** Priority pre-selected in the create form. */
export const DEFAULT_PRIORITY: Priority = 'Medium';

/** Page-size options for the list view; the first entry is the default. */
export const PAGE_SIZES = [10, 20, 50] as const;
export type PageSize = (typeof PAGE_SIZES)[number];
export const DEFAULT_PAGE_SIZE: PageSize = 10;

/** Narrowing guard for the `?perPage=` query param. */
export function isPageSize(value: number): value is PageSize {
  return (PAGE_SIZES as readonly number[]).includes(value);
}

/** Narrowing guard for untrusted input (e.g. the `?status=` query param). */
export function isStatus(value: unknown): value is Status {
  return typeof value === 'string' && (STATUSES as readonly string[]).includes(value);
}

/** Narrowing guard for untrusted input (e.g. a `?priority=` query param). */
export function isPriority(value: unknown): value is Priority {
  return typeof value === 'string' && (PRIORITIES as readonly string[]).includes(value);
}
