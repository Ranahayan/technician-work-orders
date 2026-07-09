'use client';

import { useEffect, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

import { Button } from '@/components/ui/button';
import { Input, Select } from '@/components/ui/form-controls';
import { STATUSES } from '@/lib/constants';
import { type MessageKey, statusLabel, t } from '@/lib/i18n';

const SORT_OPTIONS: { value: string; labelKey: MessageKey }[] = [
  { value: 'createdAt:desc', labelKey: 'sort.newest' },
  { value: 'createdAt:asc', labelKey: 'sort.oldest' },
  { value: 'updatedAt:desc', labelKey: 'sort.updated' },
  { value: 'title:asc', labelKey: 'sort.title' },
  { value: 'priority:desc', labelKey: 'sort.priority' },
  { value: 'status:asc', labelKey: 'sort.status' },
];
const DEFAULT_SORT = 'createdAt:desc';

/**
 * Client filter bar. Status and sort apply immediately; the title search is
 * debounced. All write to the URL (`?status`, `?q`, `?sort`, `?dir`) via
 * `router.replace`; changing any filter resets `?page`. The server list page
 * reads those params.
 */
export function FilterBar() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const currentStatus = searchParams.get('status') ?? '';
  const currentQ = searchParams.get('q') ?? '';
  const currentSortValue = `${searchParams.get('sort') ?? 'createdAt'}:${searchParams.get('dir') ?? 'desc'}`;
  const sortValue = SORT_OPTIONS.some((option) => option.value === currentSortValue) ? currentSortValue : DEFAULT_SORT;
  const [query, setQuery] = useState(currentQ);

  // Re-sync the input when `q` changes in the URL from outside this component —
  // Back/Forward, the Clear button, a shared link. Without this the local
  // `query` (seeded once at mount) stays stale and the debounced effect below
  // re-applies it, silently undoing Back navigation. This is React's "adjust
  // state during render" pattern (not an effect), so there's no extra render;
  // the guard means it never fights in-progress typing — while typing, the URL
  // (`currentQ`) hasn't changed yet, so the branch doesn't run.
  const [lastSyncedQ, setLastSyncedQ] = useState(currentQ);
  if (currentQ !== lastSyncedQ) {
    setLastSyncedQ(currentQ);
    setQuery(currentQ);
  }

  const hasFilter = currentStatus !== '' || currentQ !== '';

  function pushParams(mutate: (params: URLSearchParams) => void) {
    const params = new URLSearchParams(Array.from(searchParams.entries()));
    mutate(params);
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  // Debounced title search; resets to page 1. Early-returns once the URL matches.
  useEffect(() => {
    if (query === currentQ) return;
    const id = setTimeout(() => {
      const params = new URLSearchParams(Array.from(searchParams.entries()));
      if (query) params.set('q', query);
      else params.delete('q');
      params.delete('page');
      const qs = params.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    }, 300);
    return () => clearTimeout(id);
  }, [query, currentQ, searchParams, pathname, router]);

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
      <div className="relative flex-1">
        <SearchIcon />
        <Input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t('filter.search.placeholder')}
          aria-label={t('filter.search.label')}
          autoComplete="off"
          spellCheck={false}
          className="pl-9"
        />
      </div>
      <Select
        value={currentStatus}
        onChange={(event) => {
          const value = event.target.value;
          pushParams((params) => {
            if (value) params.set('status', value);
            else params.delete('status');
            params.delete('page');
          });
        }}
        aria-label={t('filter.status.label')}
        className="sm:w-44"
      >
        <option value="">{t('filter.status.all')}</option>
        {STATUSES.map((status) => (
          <option key={status} value={status}>
            {statusLabel(status)}
          </option>
        ))}
      </Select>
      <Select
        value={sortValue}
        onChange={(event) => {
          const [sort, dir] = event.target.value.split(':');
          pushParams((params) => {
            params.set('sort', sort);
            params.set('dir', dir);
            params.delete('page');
          });
        }}
        aria-label={t('filter.sort.label')}
        className="sm:w-52"
      >
        {SORT_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {t(option.labelKey)}
          </option>
        ))}
      </Select>
      {hasFilter && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            setQuery('');
            const params = new URLSearchParams(Array.from(searchParams.entries()));
            params.delete('status');
            params.delete('q');
            params.delete('page');
            const qs = params.toString();
            router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
          }}
        >
          {t('action.clear')}
        </Button>
      )}
    </div>
  );
}

function SearchIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden
      className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-steel"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
    >
      <circle cx="7" cy="7" r="4.5" />
      <path d="M10.5 10.5L14 14" />
    </svg>
  );
}
