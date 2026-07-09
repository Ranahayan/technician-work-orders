import Link from 'next/link';

import { BrandMark } from '@/components/brand-mark';
import { buttonVariants } from '@/components/ui/button';
import { t } from '@/lib/i18n';

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 py-20 text-center">
      <BrandMark className="h-8 w-8 opacity-70" />
      <div className="space-y-1">
        <h1 className="font-display text-xl font-semibold">{t('detail.notFound.title')}</h1>
        <p className="text-sm text-steel">{t('detail.notFound.body')}</p>
      </div>
      <Link href="/" className={buttonVariants({ variant: 'secondary', size: 'sm' })}>
        {t('action.backToList')}
      </Link>
    </div>
  );
}
