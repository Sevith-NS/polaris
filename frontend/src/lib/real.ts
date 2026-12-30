import type { Account, HoldingRow, HoldingsResponse, SyncStatus } from '@/types/api';
import { ApiError } from './api';
import { formatMoney, timeAgo } from './format';
import { sortRows, type Sort } from './sort';

/** What the last live read of one real account found. */
export type RealRead = { account: Account; data?: HoldingsResponse; error: unknown };

/** Units of the base currency for one of `currency`, and when it was quoted. */
export type Rate = { currency: string; rate: number; asOf: string | null };

export type RealTotals = {
  base: string;
  /** In `base`. Null when nothing could be read or valued: zero is only for accounts that hold nothing. */
  value: number | null;
  /** Unrealised, over the holdings whose cost is known. Null when no cost is known. */
  pnl: number | null;
  /** What those holdings cost. */
  invested: number | null;
  /** Accounts that couldn't be read, so `value` doesn't cover them. */
  missing: string[];
  /** Holdings with no price, so `value` doesn't cover them. */
  leftOut: string[];
  /** Held at the broker, in rows Polaris couldn't read. */
  notShown: string[];
  /** An exchange rate is missing, which is why there is no `value`. */
  noRate: boolean;
  /** The exchange rates in `value`, one for each currency. Empty when none was used, or the API doesn't send them. */
  rates: Rate[];
  /** The oldest read among the accounts shown. */
  asOf: string | null;
};

/** One rate for each foreign currency with a priced holding: the oldest, when accounts were read at different times. */
function usedRates(read: HoldingsResponse[]): Rate[] {
  const used = new Map<string, Rate>();
  for (const { fx, holdings } of read) {
    for (const [currency, { rate, as_of: asOf }] of Object.entries(fx ?? {})) {
      if (rate === null || !holdings.some((r) => r.currency === currency && r.market_value !== null)) continue;
      const seen = used.get(currency);
      if (!seen || (asOf ?? '') < (seen.asOf ?? '')) used.set(currency, { currency, rate: Number(rate), asOf });
    }
  }
  return [...used.values()];
}

/** "1 USD = ₹84.92, 5m ago". A small rate is turned round, because nobody quotes a rupee in dollars. */
export function rateText({ currency, rate, asOf }: Rate, base: string): string {
  const pair = rate < 0.1 ? `1 ${base} = ${formatMoney(1 / rate, currency)}` : `1 ${currency} = ${formatMoney(rate, base)}`;
  return `${pair}, ${asOf ? timeAgo(asOf) : 'time not known'}`;
}

export const REAL_SORTS = ['symbol', 'account', 'day', 'value', 'unrealised'] as const;
export type RealSort = (typeof REAL_SORTS)[number];
/** A holding with the name of the account it is in. */
export type RealRow = HoldingRow & { accountName: string };

/** By value unless a column is chosen. A gain is in its row's own currency, so it is compared after converting. */
export function sortHoldings(rows: RealRow[], sort: Sort<RealSort> | null): RealRow[] {
  const byValue = [...rows].sort((a, b) => Number(b.market_value_base ?? b.market_value) - Number(a.market_value_base ?? a.market_value));
  return sortRows(byValue, sort, (r, key) => (
    key === 'symbol' ? r.broker_symbol : key === 'account' ? r.accountName : key === 'day' ? r.day_change_pct : key === 'value' ? r.market_value_base
      : r.unrealized_pnl !== null && r.fx_rate !== null ? Number(r.unrealized_pnl) * Number(r.fx_rate) : null));
}

/** What real accounts add up to, naming everything the total doesn't cover. */
export function realTotals(reads: RealRead[]): RealTotals {
  const read = reads.flatMap((r) => (r.data ? [r.data] : []));
  const rows = read.flatMap((h) => h.holdings);
  const priced = rows.filter((r) => r.market_value !== null);
  const costed = priced.filter((r) => r.unrealized_pnl !== null && r.invested !== null);
  // A total without the holdings in one currency would be far off, so there is none.
  const noRate = priced.some((r) => r.fx_rate === null);
  const sum = (of: typeof rows, value: (r: (typeof rows)[number]) => number) =>
    (noRate || !read.length || (rows.length > 0 && !of.length) ? null : of.reduce((total, r) => total + value(r), 0));

  return {
    base: read[0]?.base_currency ?? reads[0]?.account.currency ?? 'INR',
    value: sum(priced, (r) => Number(r.market_value_base)),
    pnl: sum(costed, (r) => Number(r.unrealized_pnl) * Number(r.fx_rate)),
    invested: sum(costed, (r) => Number(r.invested) * Number(r.fx_rate)),
    missing: reads.filter((r) => !r.data).map((r) => r.account.name),
    leftOut: read.flatMap((h) => h.totals.left_out),
    notShown: read.flatMap((h) => h.not_shown),
    noRate,
    rates: usedRates(read),
    asOf: read.flatMap((h) => h.as_of ?? []).sort()[0] ?? null,
  };
}

/** The account's state as its last read found it, which can be newer than the account list. */
export function readStatus({ account, data, error }: RealRead): SyncStatus {
  if (error instanceof ApiError && error.code === 'needs_reconnect') return 'needs_reconnect';
  if (error && !data) return 'error';
  return account.sync?.status ?? 'connected';
}
