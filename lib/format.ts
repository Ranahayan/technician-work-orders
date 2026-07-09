/**
 * Display-only formatting helpers.
 *
 * `workOrderSerial` turns a uuid into a short, asset-tag-style reference
 * (e.g. "WO-3F9A2C") for humans to scan. It is display only — routing and
 * identity always use the full id.
 */

export function workOrderSerial(id: string): string {
  const hex = id.replace(/[^a-fA-F0-9]/g, '').slice(0, 6).toUpperCase();
  return `WO-${hex.padEnd(6, '0')}`;
}

const relative = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });

/** Compact relative time, e.g. "just now", "3 minutes ago", "2 days ago". */
export function formatRelativeTime(iso: string, now: Date = new Date()): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return '';
  const diffMs = then - now.getTime();
  const abs = Math.abs(diffMs);
  const MIN = 60_000;
  const HOUR = 60 * MIN;
  const DAY = 24 * HOUR;
  if (abs < MIN) return 'just now';
  if (abs < HOUR) return relative.format(Math.round(diffMs / MIN), 'minute');
  if (abs < DAY) return relative.format(Math.round(diffMs / HOUR), 'hour');
  if (abs < 30 * DAY) return relative.format(Math.round(diffMs / DAY), 'day');
  return formatDate(iso);
}

/** Absolute date, e.g. "Jul 8, 2026". */
export function formatDate(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? ''
    : d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

/** Absolute date + time, e.g. "Jul 8, 2026, 10:15 AM". */
export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' });
}

/** Human-friendly file size, e.g. "834 KB", "1.2 MB". */
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
