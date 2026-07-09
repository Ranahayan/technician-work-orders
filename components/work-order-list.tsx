import Link from 'next/link';

import { PriorityGauge } from '@/components/priority-gauge';
import { StatusBadge } from '@/components/status-badge';
import { Card } from '@/components/ui/card';
import type { SortKey } from '@/lib/data';
import { formatDateTime, formatRelativeTime, workOrderSerial } from '@/lib/format';
import { t } from '@/lib/i18n';
import type { WorkOrder } from '@/lib/types';

/**
 * The dispatch board — a list of work-order "ticket" rows.
 *
 * Each row shows the timestamp that matches the active sort so the visible
 * times stay consistent with the ordering: creation time when sorting by
 * createdAt (Newest/Oldest first), otherwise last-updated time. Without this,
 * "Newest first" (createdAt) but showing updatedAt makes the list look
 * scrambled whenever an old order was recently edited.
 */
export function WorkOrderList({ orders, sort }: { orders: WorkOrder[]; sort: SortKey }) {
  const timeField: 'createdAt' | 'updatedAt' = sort === 'createdAt' ? 'createdAt' : 'updatedAt';
  const timeLabel = t(sort === 'createdAt' ? 'list.time.created' : 'list.time.updated');

  return (
    <Card className="overflow-hidden">
      <ul className="divide-y divide-line">
        {orders.map((order) => (
          <li key={order.id}>
            <WorkOrderRow order={order} timeField={timeField} timeLabel={timeLabel} />
          </li>
        ))}
      </ul>
    </Card>
  );
}

function WorkOrderRow({
  order,
  timeField,
  timeLabel,
}: {
  order: WorkOrder;
  timeField: 'createdAt' | 'updatedAt';
  timeLabel: string;
}) {
  const timestamp = order[timeField];
  return (
    <Link
      href={`/work-orders/${order.id}`}
      className="group relative flex flex-col gap-2 py-3.5 pl-5 pr-4 transition-colors hover:bg-panel-2 sm:flex-row sm:items-center sm:gap-4"
    >
      {/* Status spine — the board's scannable left edge. */}
      <span
        aria-hidden
        data-status={order.status}
        className="absolute inset-y-0 left-0 w-1"
        style={{ backgroundColor: 'var(--lamp-dot)' }}
      />
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <span translate="no" className="w-[72px] shrink-0 font-mono text-xs text-steel">
          {workOrderSerial(order.id)}
        </span>
        <span className="truncate text-sm font-medium text-ink group-hover:text-blueprint">{order.title}</span>
      </div>
      <div className="flex items-center gap-4 pl-[72px] sm:pl-0">
        <PriorityGauge priority={order.priority} />
        <StatusBadge status={order.status} />
        <div className="ml-auto shrink-0 sm:w-28 sm:text-right">
          <span className="block text-[10px] font-medium uppercase tracking-wide text-steel/70">{timeLabel}</span>
          <time
            dateTime={timestamp}
            title={`${timeLabel}: ${formatDateTime(timestamp)}`}
            className="block whitespace-nowrap font-mono text-xs text-steel"
          >
            {formatRelativeTime(timestamp)}
          </time>
        </div>
      </div>
    </Link>
  );
}
