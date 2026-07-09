import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { Card } from '@/components/ui/card';
import { WorkOrderForm } from '@/components/work-order-form';
import { getById } from '@/lib/data';
import { t } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

type Params = Promise<{ id: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params;
  const order = await getById(id);
  return { title: order ? `Edit · ${order.title}` : t('detail.notFound.title') };
}

export default async function EditWorkOrderPage({ params }: { params: Params }) {
  const { id } = await params;
  const order = await getById(id);
  if (!order) notFound();

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="space-y-2">
        <Link
          href={`/work-orders/${order.id}`}
          className="inline-flex items-center gap-1 text-sm text-steel transition-colors hover:text-ink"
        >
          <span aria-hidden>←</span> {order.title}
        </Link>
        <h1 className="font-display text-2xl font-bold tracking-tight">{t('form.edit.heading')}</h1>
      </div>
      <Card className="p-5 sm:p-6">
        <WorkOrderForm mode="edit" workOrder={order} />
      </Card>
    </div>
  );
}
