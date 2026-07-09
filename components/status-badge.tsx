import type { Status } from '@/lib/constants';
import { cn } from '@/lib/cn';
import { statusLabel } from '@/lib/i18n';

/**
 * Status "lamp" badge. Colors come from CSS variables set by the
 * `[data-status="…"]` rules in globals.css, so light/dark themes flip for free.
 */
export function StatusBadge({ status, className }: { status: Status; className?: string }) {
  return (
    <span
      data-status={status}
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium',
        className,
      )}
      style={{ color: 'var(--lamp-fg)', backgroundColor: 'var(--lamp-bg)' }}
    >
      <span aria-hidden className="size-1.5 rounded-full" style={{ backgroundColor: 'var(--lamp-dot)' }} />
      {statusLabel(status)}
    </span>
  );
}
