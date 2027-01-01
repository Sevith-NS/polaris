'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import { readSort, writeSort, type Sort } from './sort';

/** A table's sort, kept in the address as `?sort=-value`, so it survives a reload and can be shared. */
export function useSort<K extends string>(keys: readonly K[]): [Sort<K> | null, (next: Sort<K> | null) => void] {
  const pathname = usePathname();
  const search = useSearchParams();
  const set = (next: Sort<K> | null) => {
    const params = new URLSearchParams(search);
    if (next) params.set('sort', writeSort(next)); else params.delete('sort');
    const query = params.toString();
    // Not router.replace: that asks the server for the page again, and the rows are already here.
    window.history.replaceState(null, '', query ? `${pathname}?${query}` : pathname);
  };
  return [readSort(search.get('sort'), keys), set];
}
