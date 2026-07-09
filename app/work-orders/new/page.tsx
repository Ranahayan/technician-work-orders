import type { Metadata } from 'next';
import Link from 'next/link';

import { Card } from '@/components/ui/card';
import { WorkOrderForm } from '@/components/work-order-form';
import { t } from '@/lib/i18n';

export const metadata: Metadata = { title: 'New work order' };

export default function NewWorkOrderPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="space-y-2">
        <Link
          href="/"
          className="inline-flex items-center gap-1 text-sm text-steel transition-colors hover:text-ink"
        >
          <span aria-hidden>←</span> {t('action.backToList')}
        </Link>
        <h1 className="font-display text-2xl font-bold tracking-tight">{t('form.create.heading')}</h1>
      </div>
      <Card className="p-5 sm:p-6">
        <WorkOrderForm mode="create" />
      </Card>
    </div>
  );
}
