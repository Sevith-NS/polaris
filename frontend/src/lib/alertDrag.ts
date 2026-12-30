// Moving an alert's line on the chart: which line is grabbed, where it may go, and what is said after.

import { describeAlert } from './alerts';
import { priceDigits } from './format';
import type { Alert, AlertKind } from '../types/api';

/** How close to a line, in pixels, a press still grabs it. */
const REACH = 6;

const plain = (level: number, digits: number) => level.toFixed(digits).replace(/\.?0+$/, '');

/**
 * The level for a line dragged to `price`, as the API takes it. It stops one
 * step short of the latest price: at or past it, the alert would fire at once,
 * and an alert can't change its type. Both prices are in the unit the exchange
 * quotes, such as pence, which is also what an alert is checked against.
 */
export function draggedLevel(price: number, kind: Exclude<AlertKind, 'move_pct'>, latest: number): string {
  const above = kind === 'price_above';
  const digits = priceDigits(price);
  const level = Number(price.toFixed(digits));
  if (above ? level > latest : level < latest && level > 0) return plain(level, digits);

  const latestDigits = priceDigits(latest);
  const step = 10 ** -latestDigits;
  if (!above && level <= 0) return plain(step, latestDigits);
  const near = Number(latest.toFixed(latestDigits));
  const stop = above ? (near > latest ? near : near + step) : (near < latest ? near : near - step);
  return plain(stop, latestDigits);
}

/** The line a press at `y` grabs: the nearest within reach. Of two on one level, the later, which is drawn on top. */
export function lineNear<T extends { y: number | null }>(lines: T[], y: number): T | null {
  let best: T | null = null;
  let gap = REACH;
  for (const line of lines) {
    if (line.y === null || Math.abs(line.y - y) > gap) continue;
    best = line;
    gap = Math.abs(line.y - y);
  }
  return best;
}

/** What the toast says. The level is read in the currency people use, so pence become pounds. */
export function movedMessage(alert: Pick<Alert, 'symbol' | 'kind'>, threshold: string, currency: string | null): string {
  return `Alert moved. ${describeAlert({ ...alert, threshold }, currency)}.`;
}
