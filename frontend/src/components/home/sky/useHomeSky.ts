'use client';

import { useState } from 'react';
import { useHeld } from '@/components/portfolio/useHeld';
import { usePortfolio } from '@/context/PortfolioContext';
import { useNow } from '@/lib/browser';
import { companyStars, indexTimes, LARGE, marketLines, pageDay, starsFrom } from '@/lib/homeSky';
import { firstMarket } from '@/lib/markets';
import { realTotals } from '@/lib/real';
import { isFirst, useApi, useAskAgain, type ApiState } from '@/lib/useApi';
import { useCompanies } from '@/lib/useCompanies';
import { useQuotes } from '@/lib/useQuotes';
import type { MarketMoves, MarketPulse } from '@/types/api';

/** Prices are asked for every minute while a market is open. The list of the biggest moves can lag a little. */
const MOVES_MS = 5 * 60_000;
const EXCHANGE = { in: 'nse', us: 'nyse' };

/**
 * Whose stars Home shows, and everything about them. Real holdings come first,
 * then paper positions, then 12 large companies. Someone with a broker never
 * gets paper stars instead: when it can't be read they see the companies, marked
 * as not theirs, and how to get their own back.
 *
 * Nothing is shown until all of it has answered, because half the prices make a
 * wrong amount. What is on screen then stays while it's asked for again.
 */
export function useHomeSky(pulses: Record<'in' | 'us', ApiState<MarketPulse>>) {
  const { book, updatedAt: bookAt, profile, profileError, loading, error, refresh } = usePortfolio();
  const now = useNow();
  const { held, reads, reload, failed, ...own } = useHeld();
  const kind = own.kind === 'none' ? 'companies' as const : own.kind;
  const asking = own.waiting || (!failed && kind === 'companies' && !profile && !profileError); // which 12 companies is up to their profile
  const market = firstMarket(profile?.markets ?? []);

  const symbols = asking || failed ? [] : kind === 'companies' ? LARGE[market].map((c) => c.symbol) : held.map((h) => h.symbol);
  const prices = useQuotes([...symbols.slice(0, 250)].sort()); // one order, so two holdings that swap places aren't a new request
  const names = useCompanies(kind === 'companies' ? [] : symbols);

  const known = [pulses.in.data, pulses.us.data];
  const traded = indexTimes(known);
  const stars = kind === 'companies' ? companyStars(market, prices.quotes, traded) : starsFrom(held, prices.quotes, names.companies, traded);
  const day = now && pageDay(stars, now, undefined, traded);
  const totals = realTotals(reads);
  const from = stars.some((s) => s.market === market) || !stars.some((s) => s.market) ? market : market === 'in' ? 'us' : 'in';
  const moves = useApi<MarketMoves>(`/api/markets/moves?market=${from}`, { refreshMs: MOVES_MS, markets: [EXCHANGE[from]] });
  useAskAgain(Boolean(moves.data?.partial), moves.reload, moves.data); // a server that has just started prices 500 stocks in under a minute

  const waiting = asking || now === null || prices.first || isFirst(names);
  const sky = {
    kind, stars, now, prices, moves,
    state: failed ? 'failed' as const : waiting ? 'waiting' as const : 'ready' as const,
    /** What is still on its way. */
    doing: asking || now === null ? 'Reading your holdings' : 'Getting today’s prices',
    error, retry: () => void refresh(), retrying: loading,
    day,
    /** Money that moved has no value here, for want of an exchange rate or a price, so a sum would be wrong. */
    noRate: kind === 'real' ? totals.noRate : kind === 'paper' && Boolean(day?.counted.some((s) => s.gain === null)),
    markets: marketLines(known, stars),
    real: { reads, totals, reload },
    book,
  };

  // Someone who buys a share has a new list, and its price takes a moment. Until then they see the sky as it last was.
  const version = [kind, ...[prices, names, moves, pulses.in, pulses.us, ...reads].map((s) => s.updatedAt), bookAt].join();
  const [last, setLast] = useState({ version: '', sky });
  if (sky.state === 'ready' && last.version !== version) setLast({ version, sky });
  return sky.state === 'waiting' && kind !== 'companies' && last.version && last.sky.kind === kind ? last.sky : sky;
}

export type HomeSkyData = ReturnType<typeof useHomeSky>;
/** The same once everything it needs has arrived. */
export type ReadySky = HomeSkyData & { now: Date; day: NonNullable<HomeSkyData['day']> };
