import { changeOver } from '@/components/ui/Sparkline';
import type { Quote } from '@/types/api';

/** What a watchlist sorts by. Not by last price: a list can hold rupees and dollars, which don't compare. */
export const WATCH_KEYS = ['symbol', 'today', 'month'] as const;
export type WatchKey = (typeof WATCH_KEYS)[number];

export function sortValue(symbol: string, key: WatchKey, quotes: Record<string, Quote>, closes: Record<string, number[]>) {
  if (key === 'symbol') return symbol;
  if (key === 'month') return changeOver(closes[symbol]);
  // The row shows no change without a price, so it doesn't sort by one either.
  return quotes[symbol]?.regularMarketPrice != null ? quotes[symbol].regularMarketChangePercent : null;
}

/** The address with another list open, or the first one for null. The sort stays. */
export function listQuery(search: string, id: string | null): string {
  const params = new URLSearchParams(search);
  if (id) params.set('list', id); else params.delete('list');
  return params.size ? `?${params}` : '';
}
