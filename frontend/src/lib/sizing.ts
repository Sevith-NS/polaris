import type { PositionsResponse } from '@/types/api';
import { UNAVAILABLE, formatMoney, formatNumber, formatQuantity } from './format';
import type { AssetClass } from './instrument';

/**
 * Fixed-fractional position sizing: risk a set share of equity between entry
 * and stop. All money in the account's base currency; `fx` converts one unit
 * of the instrument's currency into it.
 */
export type SizeInput = {
  equityBase: number;
  cashBase: number;
  riskPct: number;
  entry: number;
  stop: number;
  fx: number;
  /** Crypto trades in fractions; equities in whole units. */
  fractional?: boolean;
};

export type SizeResult = {
  quantity: number;
  /** What is lost if the stop is hit, base currency. */
  riskBase: number;
  costBase: number;
  /** True when cash, not risk, set the size. */
  cappedByCash: boolean;
};

export function sizeByRisk({ equityBase, cashBase, riskPct, entry, stop, fx, fractional = false }: SizeInput): SizeResult | null {
  const perUnitRisk = (entry - stop) * fx;
  if (!(equityBase > 0 && riskPct > 0 && entry > 0 && fx > 0) || !(perUnitRisk > 0)) return null;
  const round = (q: number) => (fractional ? Math.floor(q * 1e4) / 1e4 : Math.floor(q));

  let quantity = round((equityBase * riskPct) / 100 / perUnitRisk);
  let cappedByCash = false;
  const maxByCash = round(cashBase / (entry * fx));
  if (quantity > maxByCash) {
    quantity = Math.max(0, maxByCash);
    cappedByCash = true;
  }
  return { quantity, riskBase: quantity * perUnitRisk, costBase: quantity * entry * fx, cappedByCash };
}

/** The size a paper book allows at `entry`, or null while something it needs is missing. */
export function sizeForBook({ book, riskPct, entry, stop, fx, fractional }: {
  book: Pick<PositionsResponse, 'cash' | 'positions'> | null;
  riskPct: number | null;
  entry: number | null | undefined;
  stop: number | null | undefined;
  fx: number | null;
  fractional: boolean;
}): SizeResult | null {
  if (!book || !riskPct || !entry || !stop || !fx) return null;
  const cashBase = Number(book.cash);
  const invested = book.positions.reduce((s, p) => s + Number(p.market_value ?? p.cost_basis), 0);
  return sizeByRisk({ equityBase: cashBase + invested, cashBase, riskPct, entry, stop, fx, fractional });
}

/** The line under the ticket's quantity. */
export function suggestedSize(size: SizeResult | null): string | undefined {
  if (!size || !(size.quantity > 0)) return undefined;
  const quantity = formatQuantity(size.quantity);
  return size.cappedByCash
    ? `Suggested ${quantity}. Cash limits this size below your risk budget.`
    : `Suggested ${quantity}, sized to your risk per trade.`;
}

/** The plan card's size, with what it counts. */
export function sizeWords(size: SizeResult | null, assetClass: AssetClass): string {
  if (!size) return UNAVAILABLE;
  const unit = assetClass === 'Equity' ? 'share' : 'unit';
  const coin = assetClass === 'Crypto';
  if (!(size.quantity > 0)) return coin ? 'Less than 0.0001 units' : `Less than one ${unit}`;
  return `${formatNumber(size.quantity, coin ? 4 : 0)} ${unit}${size.quantity === 1 ? '' : 's'}`;
}

const loss = (risk: number, currency: string | null) => `−${formatMoney(risk, currency)}`;

/** The plan card's money at risk. */
export function riskWords(size: SizeResult | null, currency: string | null): string {
  if (!size) return UNAVAILABLE;
  return size.quantity > 0 ? loss(size.riskBase, currency) : 'Nothing';
}

/** The ticket's order value: empty until there is a quantity. `value` is null without a price or a rate. */
export function orderValue(quantity: number, value: number | null, currency: string | null): string {
  return quantity > 0 ? formatMoney(value, currency) : '';
}

/** The ticket's money at risk. A stop on the wrong side has its own message, so nothing is said here. */
export function orderRisk({ quantity, stop, stopError, risk, currency }: {
  quantity: number; stop: string; stopError: boolean; risk: number | null; currency: string | null;
}): string {
  if (!stop) return 'No stop set';
  if (stopError || !(quantity > 0)) return '';
  return risk === null ? UNAVAILABLE : loss(risk, currency);
}
