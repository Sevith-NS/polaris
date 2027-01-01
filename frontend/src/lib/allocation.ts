import type { Company, PositionsResponse } from '@/types/api';
import { describe } from './instrument';
import type { RealRead } from './real';
import { sectorLabel } from './sky';

export type SplitBy = 'class' | 'sector' | 'currency' | 'account';

/** Money in one place. `value` is in the base currency, null without a price or a rate. `symbol` is null for cash. */
export type Part = { symbol: string | null; label: string; value: number | null; currency: string; account: string };

/** `share` is in percent. `count` is how many holdings are in it, and cash isn't one. */
export type Slice = { name: string; value: number; share: number; count: number };

/** The part nobody could name. It's always last. */
export const NOT_KNOWN = 'Not known';
const CLASSES: Record<string, string> = {
  EQUITY: 'Shares', ETF: 'Funds', MUTUALFUND: 'Funds', CRYPTOCURRENCY: 'Crypto', CURRENCY: 'Currencies', FUTURE: 'Futures', INDEX: 'Indices',
};
// What a symbol says about itself, for one nobody has looked up. A plain ticker could be a share or a fund, so it says nothing.
const FROM_SYMBOL: Record<string, string> = { Crypto: 'Crypto', Currency: 'Currencies', Future: 'Futures', Index: 'Indices' };

function nameOf(part: Part, by: SplitBy, companies: Record<string, Company | undefined>): string {
  if (by === 'currency') return part.currency;
  if (by === 'account') return part.account;
  if (part.symbol === null) return 'Cash';
  const company = companies[part.symbol];
  const kind = CLASSES[company?.kind ?? ''] ?? FROM_SYMBOL[describe(part.symbol).assetClass];
  if (by === 'class') return kind ?? NOT_KNOWN;
  return sectorLabel(company?.sector ?? null) ?? (kind && kind !== 'Shares' ? kind : NOT_KNOWN);
}

/**
 * How the money is split, largest part first and what isn't known last. `unknown`
 * names the holdings in that last part, and `leftOut` the ones with no value to
 * count, so nothing is quietly missing.
 */
export function split(parts: Part[], by: SplitBy, companies: Record<string, Company | undefined>):
{ slices: Slice[]; total: number; unknown: string[]; leftOut: string[] } {
  const groups = new Map<string, { value: number; count: number }>();
  const unknown: string[] = [];
  for (const part of parts) {
    if (!part.value) continue;
    const name = nameOf(part, by, companies);
    if (name === NOT_KNOWN) unknown.push(part.label);
    const group = groups.get(name) ?? { value: 0, count: 0 };
    groups.set(name, { value: group.value + part.value, count: group.count + (part.symbol === null ? 0 : 1) });
  }
  const total = [...groups.values()].reduce((sum, g) => sum + g.value, 0);
  return {
    total,
    slices: [...groups].map(([name, g]) => ({ name, ...g, share: (g.value / total) * 100 }))
      .sort((a, b) => Number(a.name === NOT_KNOWN) - Number(b.name === NOT_KNOWN) || b.value - a.value),
    unknown,
    leftOut: parts.filter((p) => p.value === null).map((p) => p.label),
  };
}

export function realParts(reads: RealRead[]): Part[] {
  return reads.flatMap((r) => (r.data?.holdings ?? []).map((h) => ({
    symbol: h.symbol, label: h.broker_symbol, value: h.market_value_base === null ? null : Number(h.market_value_base), currency: h.currency, account: r.account.name,
  })));
}

/** A paper portfolio counts a holding without a live price at what it cost, as the total above it does. */
export function paperParts({ account, cash, positions }: PositionsResponse): Part[] {
  return [
    ...positions.map((p) => ({ symbol: p.symbol, label: p.symbol, value: Number(p.market_value ?? p.cost_basis), currency: p.currency, account: account.name })),
    { symbol: null, label: 'Cash', value: Number(cash), currency: account.currency, account: account.name },
  ];
}
