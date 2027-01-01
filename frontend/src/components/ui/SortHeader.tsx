'use client';

import clsx from 'clsx';
import { useId, type ReactNode } from 'react';
import { nextSort, readSort, sortOptions, writeSort, type Sort, type SortColumn } from '@/lib/sort';
import { Select } from './Select';

/**
 * A table heading that sorts its column (WAI-ARIA sortable table). Numbers start
 * with the largest, so names need `first="asc"`. A third press goes back to the
 * order the table came in.
 */
export function SortHeader<K extends string>({ id, sort, onSort, first = 'desc', align = 'right', className, children }: {
  id: K;
  sort: Sort<K> | null;
  onSort: (next: Sort<K> | null) => void;
  first?: Sort['dir'];
  align?: 'left' | 'right';
  className?: string;
  children: ReactNode;
}) {
  const dir = sort?.key === id ? sort.dir : null;
  return (
    <th scope="col" aria-sort={dir ? (dir === 'asc' ? 'ascending' : 'descending') : undefined}
        className={clsx('font-normal', align === 'right' && 'text-right', className)}>
      <button type="button" onClick={() => onSort(nextSort(sort, id, first))}
              className={clsx('group inline-flex min-h-11 items-center gap-1 whitespace-nowrap transition-colors duration-fast hover:text-fg lg:min-h-9',
                align === 'right' && 'flex-row-reverse', dir && 'text-fg')}>
        {children}
        <span aria-hidden="true" className={clsx('transition-opacity duration-fast', !dir && 'opacity-0 group-hover:opacity-60 group-focus-visible:opacity-60')}>
          {(dir ?? first) === 'asc' ? '↑' : '↓'}
        </span>
      </button>
    </th>
  );
}

/** The same choice on a phone, where a list has no headings or not all of them. */
export function SortPicker<K extends string>({ columns, sort, onSort, className }: {
  columns: SortColumn<K>[];
  sort: Sort<K> | null;
  onSort: (next: Sort<K> | null) => void;
  className?: string;
}) {
  const id = useId();
  return (
    <div className={clsx('flex items-center gap-3', className)}>
      <label htmlFor={id} className="shrink-0 text-table text-fg-2">Sort by</label>
      <Select id={id} value={sort ? writeSort(sort) : ''} onChange={(v) => onSort(readSort(v, columns.map((c) => c.id)))}
              options={[{ value: '', label: 'Usual order' }, ...sortOptions(columns)]} className="min-w-0 flex-1" />
    </div>
  );
}
