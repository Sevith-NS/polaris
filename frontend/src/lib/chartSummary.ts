import type { Time } from 'lightweight-charts';
import { barTime } from './chartTime';
import { direction, formatNumber, formatPct, priceDigits } from './format';

type Point = { time: Time; low: number; high: number; close: number };

/** What a chart shows, in one sentence for people who can't see it. Undefined under two bars. */
export function chartSummary(name: string, points: Point[], timeZone: string | null = null): string | undefined {
  const [first, last] = [points[0], points.at(-1)];
  if (!first || !last || first === last) return undefined;
  const pct = (last.close / first.close - 1) * 100;
  const way = direction(pct);
  const change = way === 'flat' ? 'didn’t change' : `${way === 'up' ? 'rose' : 'fell'} ${formatPct(Math.abs(pct)).slice(1)}`;
  const low = points.reduce((m, p) => Math.min(m, p.low), Infinity);
  const high = points.reduce((m, p) => Math.max(m, p.high), -Infinity);
  const price = (n: number) => formatNumber(n, priceDigits(n));
  return `${name} ${change} from ${barTime(first.time, timeZone)} to ${barTime(last.time, timeZone)}, `
    + `with a low of ${price(low)} and a high of ${price(high)}.`;
}
