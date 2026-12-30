import type { OrderResult } from '@/types/api';
import { formatDateTime, formatMoney, formatQuantity } from './format';

/**
 * Ids for paper orders, one set per ticket. The server fills an id only once, so
 * pressing the button again after a lost reply has to send the same id. Changing
 * anything about the order gives it a new one.
 */
export function orderIds(): (...order: string[]) => string {
  const ids = new Map<string, string>();
  return (...order) => {
    const key = JSON.stringify(order);
    const id = ids.get(key) ?? crypto.randomUUID();
    ids.set(key, id);
    return id;
  };
}

/** What to say once an order is in. A shut market fills at its last price, which can be days old. */
export function fillMessage(r: OrderResult): string {
  if (r.duplicate) return 'That order was already placed.';
  const filled = `You ${r.side === 'sell' ? 'sold' : 'bought'} ${formatQuantity(r.quantity)} ${r.symbol} on paper at ${formatMoney(r.price, r.currency ?? null)}.`;
  if (!r.market_closed) return filled;
  const from = r.price_as_of ? `, from ${formatDateTime(r.price_as_of)}` : '';
  return `${filled} The market is closed, so that’s the last price before the close${from}.`;
}
