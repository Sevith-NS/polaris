'use client';

import { useRealHoldings } from '@/components/portfolio/useRealHoldings';
import { usePortfolio } from '@/context/PortfolioContext';
import { heldPaper, heldReal } from '@/lib/homeSky';
import { covers, followed, mergeNews } from '@/lib/news';
import { isFirst, refresh, useApiAll } from '@/lib/useApi';
import { useWatchlists } from '@/lib/watchlist';
import type { NewsIntel } from '@/types/intel';

/** The API keeps a company's headlines for 10 minutes. */
const FRESH_MS = 5 * 60_000;
const pathOf = (symbol: string) => `/api/news-intel?symbol=${encodeURIComponent(symbol)}`;

/**
 * Which companies someone holds or follows. Home's rule: with a broker connected
 * only real holdings count, and paper positions never stand in for them.
 */
export function useFollowing() {
  const { accounts, book, loading, error, refresh: again } = usePortfolio();
  const brokers = accounts.filter((a) => a.kind === 'real');
  const real = useRealHoldings(brokers);
  const lists = useWatchlists();

  const held = (brokers.length ? heldReal(real.reads.flatMap((r) => r.data?.holdings ?? [])) : heldPaper(book?.positions ?? [])).map((h) => h.symbol);
  const listed = (lists.data?.watchlists ?? []).flatMap((w) => w.symbols);
  const { symbols, total } = followed(held, listed);
  const unknown = !accounts.length || (!brokers.length && !book); // nobody has said yet what this person holds, or they couldn't
  const noHoldings = unknown && error !== null;
  const noLists = lists.error !== null && !lists.data;

  return {
    state: (unknown && !noHoldings && loading) || real.loading || isFirst(lists) ? 'waiting' as const
      : symbols.length ? 'ready' as const : noHoldings || noLists ? 'failed' as const : 'none' as const,
    symbols,
    about: covers(brokers.length ? 'real' : 'paper', held.length, listed.length, total),
    noHoldings, noLists,
    error: noHoldings ? error : lists.error,
    retry: () => { if (noHoldings) void again(); if (noLists) lists.reload(); },
    retrying: (noHoldings && loading) || (noLists && lists.loading),
    /** Brokers with nothing to show, so what they hold isn't covered. */
    unread: real.reads.filter((r) => !r.data),
    readAgain: real.reload,
  };
}

/** The headlines about `symbols`, as one list. It waits for every company, so stories don't move while they're read. */
export function useNewsAbout(symbols: string[]) {
  const ordered = [...symbols].sort(); // one order, so two holdings that swap places aren't a new request
  const { states, reload } = useApiAll<NewsIntel>(ordered.map(pathOf), { freshMs: FRESH_MS });
  const reads = symbols.map((symbol) => ({ symbol, ...states[ordered.indexOf(symbol)] }));
  const failed = reads.filter((r) => r.error !== null && !r.data);
  const old = reads.filter((r) => r.error !== null && r.data);

  return {
    first: reads.some(isFirst),
    loading: reads.some((r) => r.loading),
    stories: mergeNews(reads.flatMap((r) => (r.data ? [{ symbol: r.symbol, articles: r.data.articles }] : []))),
    failed: failed.map((r) => r.symbol),
    error: failed[0]?.error ?? null,
    retry: () => failed.forEach((r) => void refresh(pathOf(r.symbol), true)),
    retrying: failed.some((r) => r.loading),
    /** Headlines that couldn't be read again, for StaleNote. */
    old: {
      data: old.length ? old : undefined, error: old[0]?.error ?? null, loading: old.some((r) => r.loading), reload,
      updatedAt: old.length ? Math.min(...old.flatMap((r) => r.updatedAt ?? [])) : null,
    },
    reload,
  };
}
