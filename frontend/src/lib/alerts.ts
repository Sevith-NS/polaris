// What alerts say on screen, and the time a deleted one can still be brought back.

import { formatMoney, formatQuantity } from './format';
import { normalizeQuote } from './instrument';
import type { Alert, AlertKind } from '../types/api';

export const KIND_COPY: Record<AlertKind, { label: string; option: string; hint: string }> = {
  price_above: { label: 'Price rises to', option: 'Price rises to a level', hint: 'Fires when the price is at or above this level.' },
  price_below: { label: 'Price falls to', option: 'Price falls to a level', hint: 'Fires when the price is at or below this level.' },
  move_pct: { label: 'Day’s move reaches', option: 'Day’s move, up or down, reaches a percentage',
              hint: 'Fires when the day’s change, up or down, is at least this many percent.' },
};

/** A price an alert saw. `currency` is the quote's own (GBp is pence), or null when it isn't known. */
export function alertPrice(value: string, currency: string | null): string {
  const q = normalizeQuote({ symbol: '', regularMarketPrice: Number(value), currency });
  return formatMoney(q.price, q.currency);
}

/** A level as it was set: every decimal it has, never rounded. */
function level(value: string, currency: string | null): string {
  if (currency === null) return formatQuantity(value);
  const q = normalizeQuote({ symbol: '', regularMarketPrice: Number(value), currency });
  const decimals = (value.split('.')[1] ?? '').length + (q.price === Number(value) ? 0 : 2); // pence to pounds
  return formatMoney(q.price, q.currency, Math.max(2, decimals));
}

/** One sentence for an alert's condition, such as "RELIANCE.NS price rises to ₹3,000.00". */
export function describeAlert(a: Pick<Alert, 'symbol' | 'kind' | 'threshold'>, currency: string | null = null): string {
  return a.kind === 'move_pct' ? `${a.symbol} moves ${level(a.threshold, null)}% or more in a day`
    : `${a.symbol} ${KIND_COPY[a.kind].label.toLowerCase()} ${level(a.threshold, currency)}`;
}
