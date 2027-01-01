import { UNAVAILABLE, formatCompact, formatDay, formatNumber } from '@/lib/format';
import { describe } from '@/lib/instrument';
import { dayIn, exchangeFor } from '@/lib/sessions';
import type { Quote } from '@/types/api';
import type { QuantLevels } from '@/types/quant';

/**
 * How far the stop sits from the entry, in days of usual movement (ATR). Measured
 * from the two prices, because `atr_stop_mult` is only where the stop starts
 * before recent highs or lows move it. The API rounds to two decimals, so nothing
 * is said when a day's move is too small to measure with.
 */
export function stopWords(l: Pick<QuantLevels, 'entry' | 'stop_loss' | 'side'>, atr: number | null | undefined): string | undefined {
  if (l.entry == null || l.stop_loss == null || !atr || atr < 0.1) return undefined;
  return `${formatNumber(Math.abs(l.entry - l.stop_loss) / atr, 1)} typical daily moves ${l.side === 'short' ? 'above' : 'below'}`;
}

export const rewardWords = (r: number | null | undefined) => (r ? `${formatNumber(r, 1)} times the risk` : undefined);

/** Shares have a unit and a session. Yahoo counts a coin's volume in money over a day, and gives 0 where nobody counts. */
export function volumeWords(symbol: string, quote: Pick<Quote, 'regularMarketVolume' | 'regularMarketTime'>): { value: string; session?: string } {
  const { regularMarketVolume: volume, regularMarketTime: at } = quote;
  if (describe(symbol).assetClass !== 'Equity') return { value: volume ? formatCompact(volume) : UNAVAILABLE, session: undefined };
  const ex = exchangeFor(symbol);
  const known = typeof volume === 'number';
  return {
    value: known ? `${formatCompact(volume)} shares` : UNAVAILABLE,
    session: known && at && ex && ex !== 'crypto' ? `on ${formatDay(dayIn(new Date(at * 1000), ex.tz))}` : undefined,
  };
}
