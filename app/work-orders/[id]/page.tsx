import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { AttachmentsSection } from '@/components/attachments-section';
import { DeleteButton } from '@/components/delete-button';
import { PriorityGauge } from '@/components/priority-gauge';
import { StatusBadge } from '@/components/status-badge';
import { buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { getById } from '@/lib/data';
import { formatDateTime, formatRelativeTime, workOrderSerial } from '@/lib/format';
import { t } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

type Params = Promise<{ id: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params;
  const order = await getById(id);
  return { title: order ? order.title : t('detail.notFound.title') };
}

export default async function WorkOrderDetailPage({ params }: { params: Params }) {
  const { id } = await params;
  const order = await getById(id);
  if (!order) notFound();

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-1 text-sm text-steel transition-colors hover:text-ink"
        >
          <span aria-hidden>←</span> {t('action.backToList')}
        </Link>
        <span translate="no" className="font-mono text-xs text-steel">
          {workOrderSerial(order.id)}
        </span>
      </div>

      <Card className="relative overflow-hidden">
        <span
          aria-hidden
          data-status={order.status}
          className="absolute inset-y-0 left-0 w-1"
          style={{ backgroundColor: 'var(--lamp-dot)' }}
        />
        <div className="space-y-6 p-6">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-3">
              <StatusBadge status={order.status} />
              <PriorityGauge priority={order.priority} />
            </div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-balance">{order.title}</h1>
          </div>

          <div className="space-y-1.5">
            <h2 className="text-xs font-semibold uppercase tracking-widest text-steel">{t('field.description')}</h2>
            {order.description ? (
              // Plain text, escaped by React; whitespace-pre-wrap preserves the
              // author's line breaks. No dangerouslySetInnerHTML.
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-ink">{order.description}</p>
            ) : (
              <p className="text-sm text-steel">{t('detail.description.empty')}</p>
            )}
          </div>

          <div className="border-t border-line pt-5">
            <AttachmentsSection orderId={order.id} attachments={order.attachments ?? []} readOnly />
          </div>

          <dl className="grid grid-cols-1 gap-4 border-t border-line pt-4 text-sm sm:grid-cols-2">
            <div className="space-y-0.5">
              <dt className="text-xs text-steel">{t('field.createdAt')}</dt>
              <dd className="font-mono text-ink">{formatDateTime(order.createdAt)}</dd>
            </div>
            <div className="space-y-0.5">
              <dt className="text-xs text-steel">{t('field.updatedAt')}</dt>
              <dd className="font-mono text-ink">
                {formatDateTime(order.updatedAt)}{' '}
                <span className="text-steel">({formatRelativeTime(order.updatedAt)})</span>
              </dd>
            </div>
          </dl>
        </div>
      </Card>

      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link href={`/work-orders/${order.id}/edit`} className={buttonVariants({ variant: 'secondary' })}>
            {t('action.edit')}
          </Link>
          <DeleteButton id={order.id} />
        </div>
        {/* Same destination as the "Back to work orders" link, as a button opposite Edit/Delete. */}
        <Link href="/" className={buttonVariants({ variant: 'secondary' })}>
          {t('action.exit')}
        </Link>
      </div>
    </div>
  );
}
