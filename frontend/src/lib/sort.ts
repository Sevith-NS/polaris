import { toNumber } from './format';

/** The column a table is sorted by. In the address it reads `value`, or `-value` for largest first. */
export type Sort<K extends string = string> = { key: K; dir: 'asc' | 'desc' };

export function readSort<K extends string>(spec: string | null, keys: readonly K[]): Sort<K> | null {
  const key = keys.find((k) => k === spec?.replace(/^-/, ''));
  return key ? { key, dir: spec!.startsWith('-') ? 'desc' : 'asc' } : null;
}

export const writeSort = (sort: Sort) => (sort.dir === 'desc' ? `-${sort.key}` : sort.key);

/** What pressing a heading does: its first way, then the other way, then back to the usual order. */
export function nextSort<K extends string>(now: Sort<K> | null, key: K, first: Sort['dir'] = 'desc'): Sort<K> | null {
  if (now?.key !== key) return { key, dir: first };
  return now.dir === first ? { key, dir: first === 'desc' ? 'asc' : 'desc' } : null;
}

/** A column that can be sorted, for a picker. */
export type SortColumn<K extends string = string> = { id: K; label: string; first?: Sort['dir'] };

/** Every column both ways, first way first. Columns that start with A hold names. */
export const sortOptions = (columns: SortColumn[]) => columns.flatMap(({ id, label, first = 'desc' }) => {
  const [one, two] = first === 'asc' ? ['A to Z', 'Z to A'] : ['highest first', 'lowest first'];
  return [
    { value: writeSort({ key: id, dir: first }), label: `${label}, ${one}` },
    { value: writeSort({ key: id, dir: first === 'asc' ? 'desc' : 'asc' }), label: `${label}, ${two}` },
  ];
});

type Value = number | string | null | undefined;

/** Rows in the order of `sort`. A missing value is last both ways: it isn't the smallest, it isn't known. */
export function sortRows<T, K extends string>(rows: T[], sort: Sort<K> | null, value: (row: T, key: K) => Value): T[] {
  if (!sort) return rows;
  const sign = sort.dir === 'asc' ? 1 : -1;
  return [...rows].sort((a, b) => {
    const x = value(a, sort.key); const y = value(b, sort.key);
    const noX = x === null || x === undefined || x === ''; const noY = y === null || y === undefined || y === '';
    if (noX || noY) return Number(noX) - Number(noY);
    const n = toNumber(x); const m = toNumber(y);
    return sign * (n !== null && m !== null ? n - m : String(x).localeCompare(String(y), 'en', { sensitivity: 'base' }));
  });
}
