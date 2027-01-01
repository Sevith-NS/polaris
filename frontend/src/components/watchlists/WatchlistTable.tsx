'use client';

import Link from 'next/link';
import { Change } from '@/components/ui/Change';
import { SortHeader } from '@/components/ui/SortHeader';
import Sparkline, { changeOver } from '@/components/ui/Sparkline';
import { sortRows } from '@/lib/sort';
import type { ApiState } from '@/lib/useApi';
import { useQuotes } from '@/lib/useQuotes';
import { useSort } from '@/lib/useSort';
import type { Quote } from '@/types/api';
import { sortValue, WATCH_KEYS } from './order';
import { PriceCell } from './PriceCell';
import { QuotesNote } from './QuotesNote';
import { RemoveButton } from './RemoveButton';

/** One row: its quote and 1-month closes come from the table's single batch request. */
function Row({ symbol, q, closes, failed, detail, onRemove }: {
  symbol: string; q?: Quote; closes?: number[]; failed: boolean; detail?: string; onRemove?: (s: string) => void;
}) {
  const enc = encodeURIComponent(symbol);
  const priced = q?.regularMarketPrice != null;
  const month = changeOver(closes);

  return (
    <tr className="border-b border-white/[0.07] last:border-0">
      <th scope="row" className="w-full max-w-0 py-2 pr-2 text-left font-normal">
        <Link href={`/s/${enc}`} className="flex min-h-11 flex-col justify-center hover:underline">
          <span className="ticker truncate">{symbol}</span>
          {q?.shortName && q.shortName !== symbol && <span className="truncate text-caption text-fg-3">{q.shortName}</span>}
          {detail && <span className="truncate text-caption text-fg-2 tabular">{detail}</span>}
        </Link>
      </th>
      <td className="whitespace-nowrap py-2 text-right tabular">
        <PriceCell q={q} failed={failed} />
      </td>
      <td className="whitespace-nowrap py-2 pl-2 text-right">{priced ? <Change pct={q.regularMarketChangePercent} /> : null}</td>
      <td className="hidden py-2 pl-4 sm:table-cell">
        {month === null ? (q || failed ? <span className="block text-right text-caption text-fg-3">No chart</span> : null) : (
          <span className="flex items-center justify-end gap-3">
            <Sparkline data={closes} className="h-8 w-24 shrink-0" />
            <Change pct={month} className="min-w-20 justify-end" />
          </span>
        )}
      </td>
      {onRemove && (
        <td className="py-2 text-right">
          <RemoveButton symbol={symbol} onRemove={onRemove} className="ml-auto" />
        </td>
      )}
    </tr>
  );
}

/**
 * Without `onRemove` the table is read-only (broker watchlists). `details` adds a line under a symbol.
 * `list` is the request the symbols came from, so a failed refresh of it or the prices is said once.
 */
export function WatchlistTable({ name, symbols, details, list, onRemove }: {
  name: string; symbols: string[]; details?: Record<string, string>; list?: ApiState<unknown>; onRemove?: (s: string) => void;
}) {
  const prices = useQuotes(symbols);
  const { quotes, closes, error } = prices;
  const [sort, setSort] = useSort(WATCH_KEYS);
  return (
    <>
    <QuotesNote prices={prices} list={list} />
    <div className="overflow-x-auto">
      <table className="w-full text-table">
        <caption className="sr-only">{name}, with the last price, the day&apos;s change, and one month</caption>
        <thead>
          <tr className="border-b border-white/10 text-left text-caption text-fg-3">
            <SortHeader id="symbol" sort={sort} onSort={setSort} first="asc" align="left">Symbol</SortHeader>
            <th scope="col" className="py-2 text-right font-normal">Last</th>
            <SortHeader id="today" sort={sort} onSort={setSort} className="pl-2">Day</SortHeader>
            <SortHeader id="month" sort={sort} onSort={setSort} className="hidden pl-4 sm:table-cell">1 month</SortHeader>
            {onRemove && <th scope="col" className="w-11 py-2"><span className="sr-only">Remove</span></th>}
          </tr>
        </thead>
        <tbody>
          {sortRows(symbols, sort, (s, key) => sortValue(s, key, quotes, closes)).map((s) => <Row key={s} symbol={s} q={quotes[s]} closes={closes[s]} failed={Boolean(error)}
                                   detail={details?.[s]} onRemove={onRemove} />)}
        </tbody>
      </table>
    </div>
    </>
  );
}
