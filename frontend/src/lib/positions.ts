import type { PositionRow, PositionsResponse } from '@/types/api';

// What each engine is told about the paper portfolio. The API sets the limits.

/** The risk report measures at most this many holdings. */
export const RISK_MAX = 12;
const CHAT_MAX = 12;
const DESK_MAX = 100;

/** For ordering only: what a holding is worth, or what it cost when it has no live price. */
const size = (p: PositionRow) => Number(p.market_value ?? p.cost_basis);

/** The `max` largest holdings, largest first. `keep` is always among them when it is held. */
export function largestPositions(positions: PositionRow[], max: number, keep?: string): PositionRow[] {
  const sorted = [...positions].sort((a, b) => size(b) - size(a));
  const top = sorted.slice(0, max);
  const kept = sorted.find((p) => p.symbol === keep);
  return kept && !top.includes(kept) ? [...top.slice(0, max - 1), kept] : top;
}

/**
 * What the risk report is asked to measure. A holding in another currency with
 * no exchange rate can't be weighed against the rest, so it is left out and
 * named in `noRate`, never counted as if one dollar were one rupee. `key` changes
 * when the holdings do, so a price that moves doesn't ask for the report again.
 */
export function riskRequest(book: PositionsResponse) {
  const base = book.account.currency;
  const rate = (p: PositionRow) => (p.currency === base ? 1 : Number(p.fx_rate));
  const measured = largestPositions(book.positions.filter((p) => rate(p) > 0), RISK_MAX);
  return {
    measured,
    key: measured.map((p) => `${p.symbol}:${p.quantity}`).sort().join(),
    noRate: book.positions.filter((p) => !(rate(p) > 0)).map((p) => p.symbol),
    body: measured.length ? {
      balance: Number(book.cash),
      positions: measured.map((p) => ({
        symbol: p.symbol, shares: Number(p.quantity), averagePrice: Number(p.avg_cost) / rate(p), fx_rate: rate(p),
      })),
    } : null,
  };
}

/**
 * What the research desk needs to value the whole book in the account's currency.
 * A rate that isn't known is left out, so the desk says it can't size instead of guessing.
 */
export function deskPortfolio(book: PositionsResponse, symbol: string) {
  return {
    balance: Number(book.cash),
    account_currency: book.account.currency,
    positions: largestPositions(book.positions, DESK_MAX, symbol).map((p) => ({
      symbol: p.symbol, shares: Number(p.quantity), averagePrice: Number(p.avg_cost), currency: p.currency,
      ...(Number(p.fx_rate) > 0 ? { fx_rate: Number(p.fx_rate) } : {}),
    })),
  };
}

/** What Ask Polaris is told: the largest holdings, the one on screen, and how many are missing. */
export function chatPortfolio(book: PositionsResponse, symbol?: string) {
  const positions = largestPositions(book.positions, CHAT_MAX, symbol);
  const left = book.positions.length - positions.length;
  return {
    currency: book.account.currency,
    cash_balance: Number(book.cash),
    positions: positions.map((p) => ({ symbol: p.symbol, quantity: Number(p.quantity), average_cost: Number(p.avg_cost) })),
    ...(left > 0 ? { holdings_left_out: left } : {}),
  };
}
