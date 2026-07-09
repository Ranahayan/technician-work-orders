'use client';

import Link from 'next/link';

import { Button, buttonVariants } from '@/components/ui/button';
import { t } from '@/lib/i18n';

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 py-20 text-center">
      <div className="space-y-1">
        <h1 className="font-display text-xl font-semibold text-balance">{t('error.title')}</h1>
        <p className="text-sm text-steel">{t('error.body')}</p>
      </div>
      <div className="flex items-center gap-3">
        <Button onClick={reset}>{t('action.retry')}</Button>
        <Link href="/" className={buttonVariants({ variant: 'secondary' })}>
          {t('action.backToList')}
        </Link>
      </div>
    </div>
  );
}
