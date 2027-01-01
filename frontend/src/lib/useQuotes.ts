'use client';

import { useState } from 'react';
import { exchangesOf } from './sessions';
import { isFirst, useApi, useAskAgain } from './useApi';
import type { Quote, QuotesResponse } from '@/types/api';

/** A coin that only Binance prices (flint_api/brokers/binance.py). Yahoo has no such symbol. */
const unpriced = (symbol: string) => symbol.endsWith('.BINANCE');

/** The one request for these symbols' quotes, or null when none of them has any. */
export function quotesPath(symbols: string[]): string | null {
  // shortcut: the API takes 250 symbols; rows past that stay unpriced. Chunk the request if a list ever gets there.
  const asked = symbols.filter((s) => !unpriced(s)).slice(0, 250);
  return asked.length ? `/api/quotes?symbols=${encodeURIComponent(asked.join(','))}` : null;
}

type Quotes = Record<string, Quote>;
/** Yahoo was busy or didn't answer, so the price is still to come. */
const isGap = (q: Quote) => Boolean(q.error) && !q.unknown;
export const hasGaps = (data?: QuotesResponse): boolean => Object.values(data?.quotes ?? {}).some(isGap);

/** A new answer over the last one. A price that couldn't be read again stays, marked as old. */
export function keepPrices(before: Quotes, now: Quotes): Quotes {
  const kept = Object.entries(now).filter(([s, q]) => isGap(q) && before[s]?.regularMarketPrice != null).map(([s]) => [s, { ...before[s], stale: true }]);
  return { ...before, ...now, ...Object.fromEntries(kept) };
}

const DAY_MS = 24 * 60 * 60_000;
type Known = { from?: QuotesResponse; at: number | null; rows: QuotesResponse };

/**
 * Quotes and a month of daily closes for watchlist rows, in one request
 * (one Yahoo call per 20 symbols on the API side), refreshed every minute, or
 * every 10 while all their markets are closed. Without `live` they are read once.
 * An answer with gaps is asked for again sooner.
 * When the list changes, rows already priced keep their numbers (and `data` and
 * `updatedAt` their age) while the new answer loads, or when it doesn't come.
 */
export function useQuotes(symbols: string[], { live = true } = {}) {
  const [known, setKnown] = useState<Known>({ at: null, rows: { quotes: {}, closes: {} } });
  const gaps = hasGaps(known.from);
  const state = useApi<QuotesResponse>(quotesPath(symbols),
    live ? { refreshMs: 60_000, markets: gaps ? undefined : exchangesOf(symbols.filter((s) => !unpriced(s))) } : { freshMs: DAY_MS });
  const { data, updatedAt, reload } = state;
  useAskAgain(gaps, reload);
  if (data && data !== known.from) {
    // A new answer: remember its rows (React's "information from previous renders" pattern).
    setKnown({ from: data, at: updatedAt, rows: { quotes: keepPrices(known.rows.quotes, data.quotes), closes: { ...known.rows.closes, ...data.closes } } });
  }
  const none: Quotes = Object.fromEntries(symbols.filter(unpriced).map((s) => [s, { symbol: s, unknown: true }]));
  return {
    ...state, data: data ?? known.from, updatedAt: data ? updatedAt : known.at,
    /** No answer yet for this list, though rows from the one before may have prices. */
    first: isFirst(state),
    quotes: { ...keepPrices(known.rows.quotes, data?.quotes ?? {}), ...none }, closes: { ...known.rows.closes, ...data?.closes },
  };
}

/** The currency each symbol is quoted in, as its quote names it (GBp is pence). Null while it isn't known. */
export function useCurrencies(symbols: string[]): (symbol: string) => string | null {
  const { quotes } = useQuotes([...new Set(symbols)], { live: false });
  return (symbol) => quotes[symbol]?.currency ?? null;
}
