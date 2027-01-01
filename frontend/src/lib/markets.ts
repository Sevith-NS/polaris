import type { Market, MarketPulse } from '@/types/api';
import { formatNumber } from './format';

/** The markets a person can choose. The API takes more, but nothing on screen follows those yet. */
export const OFFERED_MARKETS: { id: Market; label: string; hint: string }[] = [
  { id: 'india', label: 'India', hint: 'NSE and BSE' },
  { id: 'us', label: 'United States', hint: 'NYSE and Nasdaq' },
];

/** What the choice does, under the question in setup and in Settings. */
export const MARKETS_NOTE = 'This decides which market Home and Markets show first. You can look up and paper trade both either way.';

/** The offered part of a saved list, which can hold markets that were offered before. */
export const offeredOf = (saved: Market[]): Market[] =>
  OFFERED_MARKETS.map((m) => m.id).filter((id) => saved.includes(id));

/** `chosen` with `id` switched on or off, always in the same order. */
export const toggled = (chosen: Market[], id: Market): Market[] =>
  offeredOf(chosen.includes(id) ? chosen.filter((x) => x !== id) : [...chosen, id]);

/** The market Home and Markets open on for these saved markets: the US only for someone who left India out. */
export const firstMarket = (saved: Market[]): 'in' | 'us' =>
  saved.includes('us') && !saved.includes('india') ? 'us' : 'in';

/** The list Markets opens on. */
export const defaultUniverse = (saved: Market[]): string => (firstMarket(saved) === 'us' ? 'us_large' : 'nifty50');

/** "Across NIFTY 500 stocks, 312 are up and 1 is down." */
export function breadthSentence(b: MarketPulse['breadth']): string {
  const count = (n: number) => (n === 0 ? 'none is' : `${formatNumber(n, 0)} ${n === 1 ? 'is' : 'are'}`);
  const across = `Across ${b.partial ? `${formatNumber(b.priced, 0)} of ${formatNumber(b.scanned, 0)} ` : ''}${b.universe},`;
  if (b.advancing === b.priced) return `${across} all ${formatNumber(b.priced, 0)} are up.`;
  if (b.declining === b.priced) return `${across} all ${formatNumber(b.priced, 0)} are down.`;
  return `${across} ${count(b.advancing)} up and ${count(b.declining)} down.`;
}
