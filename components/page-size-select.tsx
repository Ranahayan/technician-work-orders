'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';

import { Select } from '@/components/ui/form-controls';
import { DEFAULT_PAGE_SIZE, PAGE_SIZES } from '@/lib/constants';
import { t } from '@/lib/i18n';

/**
 * Rows-per-page control (10 / 20 / 50). Writes `?perPage` to the URL and resets
 * `?page`; the default size is omitted from the URL to keep it clean. The server
 * list page reads the param and slices accordingly.
 */
export function PageSizeSelect({ value }: { value: number }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  return (
    <label className="flex items-center gap-2 text-xs text-steel">
      {t('pagination.perPage')}
      <Select
        value={String(value)}
        onChange={(event) => {
          const next = Number(event.target.value);
          const params = new URLSearchParams(Array.from(searchParams.entries()));
          if (next === DEFAULT_PAGE_SIZE) params.delete('perPage');
          else params.set('perPage', String(next));
          params.delete('page');
          const qs = params.toString();
          router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
        }}
        aria-label={t('pagination.perPage')}
        className="w-18"
      >
        {PAGE_SIZES.map((size) => (
          <option key={size} value={size}>
            {size}
          </option>
        ))}
      </Select>
    </label>
  );
}
