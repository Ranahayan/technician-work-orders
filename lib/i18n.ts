import type { Priority, Status } from '@/lib/constants';

/**
 * Minimal internationalization: one static dictionary + a typed `t()` helper.
 *
 * Every user-facing string routes through `t()` so the UI is localization-ready
 * with no later retrofit. `t()` is a plain function (no hooks), so it works in
 * both Server and Client Components.
 *
 * Adding a locale:
 *   1. Add a dictionary object with the SAME keys as `en`.
 *   2. Register it in `dictionaries` — the `satisfies` check enforces full key
 *      coverage at compile time (a missing key is a type error).
 *   3. Resolve the active locale where you call `t()` (request header, cookie, or
 *      route segment). This scaffold defaults to `en`.
 */

const en = {
  // App shell
  'app.name': 'Technician Work Orders',
  'app.tagline': 'Create, track, and manage technician work orders.',
  'app.footer': 'File-based demo — no database.',
  'a11y.skipToContent': 'Skip to content',

  // Generic actions
  'action.new': 'New work order',
  'action.save': 'Save',
  'action.saving': 'Saving…',
  'action.create': 'Create work order',
  'action.creating': 'Creating…',
  'action.cancel': 'Cancel',
  'action.edit': 'Edit',
  'action.delete': 'Delete',
  'action.deleting': 'Deleting…',
  'action.retry': 'Try again',
  'action.confirm': 'Confirm',
  'action.exit': 'Exit',
  'action.backToList': 'Back to work orders',
  'action.clear': 'Clear filters',

  // Field labels
  'field.title': 'Title',
  'field.description': 'Description',
  'field.priority': 'Priority',
  'field.status': 'Status',
  'field.createdAt': 'Created',
  'field.updatedAt': 'Last updated',
  'field.attachments': 'Attachments',

  // List page
  'list.heading': 'Work orders',
  'list.summary': 'Showing {count} of {total}',
  'list.empty.title': 'No work orders yet',
  'list.empty.body': 'Create your first work order to get started.',
  'list.noResults.title': 'No matching work orders',
  'list.noResults.body': 'Try a different search term or status filter.',
  'list.time.created': 'Created',
  'list.time.updated': 'Updated',

  // Filter / search
  'filter.search.label': 'Search by title',
  'filter.search.placeholder': 'Search work orders…',
  'filter.status.label': 'Filter by status',
  'filter.status.all': 'All statuses',
  'filter.sort.label': 'Sort by',
  'sort.newest': 'Newest first',
  'sort.oldest': 'Oldest first',
  'sort.updated': 'Recently updated',
  'sort.title': 'Title (A–Z)',
  'sort.priority': 'Priority (high first)',
  'sort.status': 'Status',
  'pagination.label': 'Pagination',
  'pagination.prev': 'Previous',
  'pagination.next': 'Next',
  'pagination.page': 'Page {page} of {total}',
  'pagination.perPage': 'Per page',

  // Form
  'form.create.heading': 'New work order',
  'form.edit.heading': 'Edit work order',
  'form.title.placeholder': 'e.g. Replace HVAC filter on unit 4',
  'form.description.placeholder': 'Describe the work to be done…',
  'form.hint.optional': 'Optional',
  'form.error.summary': 'Please fix the errors below.',
  'form.error.generic': 'Something went wrong. Please try again.',
  'form.success.created': 'Work order created.',
  'form.success.updated': 'Work order updated.',

  // Detail
  'detail.description.empty': 'No description provided.',
  'detail.notFound.title': 'Work order not found',
  'detail.notFound.body': 'It may have been deleted.',

  // Error boundary
  'error.title': 'Something went wrong',
  'error.body': 'An unexpected error occurred. Please try again.',

  // Delete
  'delete.title': 'Delete work order?',
  'delete.confirm': 'Delete this work order? This action cannot be undone.',
  'delete.success': 'Work order deleted.',

  // Attachments (uploads bonus)
  'attachments.heading': 'Attachments',
  'attachments.empty': 'No attachments yet.',
  'attachments.add': 'Add files',
  'attachments.uploading': 'Uploading…',
  'attachments.remove': 'Remove {name}',
  'attachments.remove.title': 'Remove attachment?',
  'attachments.deleteConfirm': 'Remove this attachment?',
  'attachments.added': 'Attachment added.',
  'attachments.removed': 'Attachment removed.',
  'attachments.rejected': 'Some files were skipped — only images or PDFs under 5 MB are allowed.',
  'attachments.uploadFailed': 'Work order created, but some files could not be uploaded.',
  'attachments.hint': 'Images or PDF, up to 5 MB each.',

  // Priority labels
  'priority.Low': 'Low',
  'priority.Medium': 'Medium',
  'priority.High': 'High',

  // Status labels
  'status.Open': 'Open',
  'status.In Progress': 'In Progress',
  'status.Done': 'Done',
} as const;

export type MessageKey = keyof typeof en;

const dictionaries = {
  en,
} satisfies Record<string, Record<MessageKey, string>>;

export type Locale = keyof typeof dictionaries;

export const DEFAULT_LOCALE: Locale = 'en';
export const LOCALES = Object.keys(dictionaries) as Locale[];

type TemplateVars = Record<string, string | number>;

/**
 * Translate a key, with optional `{placeholder}` interpolation. Falls back to
 * the default-locale string, then to the key itself, so a missing translation
 * degrades gracefully instead of throwing.
 */
export function t(key: MessageKey, vars?: TemplateVars, locale: Locale = DEFAULT_LOCALE): string {
  const dict = dictionaries[locale] ?? dictionaries[DEFAULT_LOCALE];
  const template: string = dict[key] ?? en[key] ?? key;
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in vars ? String(vars[name]) : match,
  );
}

/** Localized label for a priority value (badges, selects, detail view). */
export function priorityLabel(priority: Priority, locale?: Locale): string {
  return t(`priority.${priority}`, undefined, locale);
}

/** Localized label for a status value (badges, selects, detail view). */
export function statusLabel(status: Status, locale?: Locale): string {
  return t(`status.${status}`, undefined, locale);
}
