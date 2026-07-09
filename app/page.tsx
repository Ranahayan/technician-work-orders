import Link from 'next/link';

import { BrandMark } from '@/components/brand-mark';
import { FilterBar } from '@/components/filter-bar';
import { PageSizeSelect } from '@/components/page-size-select';
import { buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { WorkOrderList } from '@/components/work-order-list';
import { cn } from '@/lib/cn';
import { DEFAULT_PAGE_SIZE, isPageSize, isStatus } from '@/lib/constants';
import { isSortKey, list } from '@/lib/data';
import { t } from '@/lib/i18n';

// Reads the mutable JSON store, so render on every request (never prerender).
export const dynamic = 'force-dynamic';

type HomeSearchParams = Promise<{
  status?: string;
  q?: string;
  sort?: string;
  dir?: string;
  page?: string;
  perPage?: string;
}>;

export default async function HomePage({ searchParams }: { searchParams: HomeSearchParams }) {
  const params = await searchParams;
  const status = isStatus(params.status) ? params.status : undefined;
  const q = params.q?.trim() || undefined;
  const sort = isSortKey(params.sort) ? params.sort : 'createdAt';
  const dir = params.dir === 'asc' ? 'asc' : 'desc';
  const requestedPerPage = Number.parseInt(params.perPage ?? '', 10);
  const perPage = isPageSize(requestedPerPage) ? requestedPerPage : DEFAULT_PAGE_SIZE;
  const requestedPage = Number.parseInt(params.page ?? '1', 10);
  const page = Number.isNaN(requestedPage) || requestedPage < 1 ? 1 : requestedPage;

  const all = await list({ status, q, sort, dir });
  const total = all.length;
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * perPage;
  const orders = all.slice(start, start + perPage);

  const isFiltered = Boolean(status || q);
  const showFilter = total > 0 || isFiltered;

  const hrefForPage = (targetPage: number): string => {
    const sp = new URLSearchParams();
    if (status) sp.set('status', status);
    if (q) sp.set('q', q);
    if (sort !== 'createdAt') sp.set('sort', sort);
    if (dir !== 'desc') sp.set('dir', dir);
    if (perPage !== DEFAULT_PAGE_SIZE) sp.set('perPage', String(perPage));
    if (targetPage > 1) sp.set('page', String(targetPage));
    const qs = sp.toString();
    return qs ? `/?${qs}` : '/';
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-bold tracking-tight">{t('list.heading')}</h1>
          <p className="text-sm text-steel" role="status" aria-live="polite">
            {total === 1 ? '1 work order' : `${total} work orders`}
          </p>
        </div>
      </header>

      {showFilter ? <FilterBar /> : null}

      {total === 0 ? (
        <EmptyState filtered={isFiltered} />
      ) : (
        <>
          <WorkOrderList orders={orders} sort={sort} />
          {total > DEFAULT_PAGE_SIZE ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <PageSizeSelect value={perPage} />
              {totalPages > 1 ? (
                <nav className="flex items-center gap-3" aria-label={t('pagination.label')}>
                  <PageLink href={hrefForPage(currentPage - 1)} disabled={currentPage <= 1}>
                    {t('pagination.prev')}
                  </PageLink>
                  <span className="font-mono text-xs text-steel">
                    {t('pagination.page', { page: currentPage, total: totalPages })}
                  </span>
                  <PageLink href={hrefForPage(currentPage + 1)} disabled={currentPage >= totalPages}>
                    {t('pagination.next')}
                  </PageLink>
                </nav>
              ) : null}
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}

function PageLink({ href, disabled, children }: { href: string; disabled: boolean; children: React.ReactNode }) {
  const className = buttonVariants({ variant: 'secondary', size: 'sm' });
  if (disabled) {
    return (
      <span aria-disabled="true" className={cn(className, 'pointer-events-none opacity-50')}>
        {children}
      </span>
    );
  }
  return (
    <Link href={href} scroll={false} className={className}>
      {children}
    </Link>
  );
}

function EmptyState({ filtered }: { filtered: boolean }) {
  return (
    <Card className="flex flex-col items-center gap-4 px-6 py-16 text-center">
      <BrandMark className="h-8 w-8 opacity-70" />
      <div className="space-y-1">
        <p className="font-display text-lg font-semibold">
          {t(filtered ? 'list.noResults.title' : 'list.empty.title')}
        </p>
        <p className="text-sm text-steel">{t(filtered ? 'list.noResults.body' : 'list.empty.body')}</p>
      </div>
      {filtered ? (
        <Link href="/" className={buttonVariants({ variant: 'secondary', size: 'sm' })}>
          {t('action.clear')}
        </Link>
      ) : (
        <Link href="/work-orders/new" className={buttonVariants({ variant: 'primary', size: 'sm' })}>
          {t('action.new')}
        </Link>
      )}
    </Card>
  );
}
