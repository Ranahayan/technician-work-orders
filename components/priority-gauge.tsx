import type { Priority } from '@/lib/constants';
import { cn } from '@/lib/cn';
import { priorityLabel } from '@/lib/i18n';

const LEVEL: Record<Priority, number> = { Low: 1, Medium: 2, High: 3 };

/**
 * Priority "gauge" — 1–3 ascending bars filled to the priority level. Encodes
 * urgency by bar COUNT (not hue alone), so it stays legible without color and
 * doesn't collide with the status lamp. Color comes from the `[data-priority]`
 * rules in globals.css.
 */
export function PriorityGauge({
  priority,
  showLabel = true,
  className,
}: {
  priority: Priority;
  showLabel?: boolean;
  className?: string;
}) {
  const level = LEVEL[priority];
  return (
    <span data-priority={priority} className={cn('inline-flex items-center gap-2', className)}>
      <span className="flex items-end gap-[3px]" aria-hidden>
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="w-1 rounded-[1px]"
            style={{
              height: `${6 + i * 3}px`,
              backgroundColor: i < level ? 'var(--gauge)' : 'var(--gauge-track)',
            }}
          />
        ))}
      </span>
      {showLabel ? (
        <span className="text-xs font-medium" style={{ color: 'var(--gauge)' }}>
          {priorityLabel(priority)}
        </span>
      ) : (
        <span className="sr-only">{priorityLabel(priority)} priority</span>
      )}
    </span>
  );
}
