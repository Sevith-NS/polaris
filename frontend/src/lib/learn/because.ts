import { formatLongDay } from '../format';
import { exchangeFor } from '../sessions';

/*
 * "Because of what you own": what happened around a holding that a lesson helps
 * to read. It names a fact and its date, never what to do with the holding.
 */
export type Because = { symbol: string; name: string; said: string; learn: string; lesson: string };

const DAY = 86_400_000;
const presidentsDay = (d: Date) => d.getUTCMonth() === 1 && d.getUTCDay() === 1 && d.getUTCDate() >= 15 && d.getUTCDate() <= 21;

/**
 * The last day by which large US investors had to list their US shares: 45 days
 * after a quarter ends, or the next working day (SEC rule 13f-1 and rule 0-3).
 * Presidents' Day is the only US holiday that can fall on it.
 */
export function filingDay(now: Date): Date {
  const year = now.getUTCFullYear();
  const days = [year - 1, year].flatMap((y) => [3, 6, 9, 12].map((month) => {
    let day = new Date(Date.UTC(y, month, 0) + 45 * DAY);
    while ([0, 6].includes(day.getUTCDay()) || presidentsDay(day)) day = new Date(day.getTime() + DAY);
    return day;
  }));
  return days.filter((d) => d <= now).at(-1)!;
}

/** At most one line for each lesson, about the largest holding it fits. `held` is largest first. */
export function becauseOf(held: { symbol: string; name: string }[], now: Date): Because[] {
  const facts: Record<string, Omit<Because, 'symbol' | 'name'>> = {
    nyse: { said: `Big US funds had to list the shares they own by ${formatLongDay(filingDay(now))}.`, learn: 'Learn how to read that.', lesson: 'fund-filings' },
    // Reserve Bank of India, Handbook of Statistics 2026, Table 181.
    nse: { said: 'In June 2026, foreign investors took ₹49,340 crore out of Indian shares.', learn: 'Learn who moves this market.', lesson: 'india-flows' },
  };
  const rows: Because[] = [];
  for (const { symbol, name } of held) {
    const place = exchangeFor(symbol);
    const fact = place && place !== 'crypto' ? facts[place.id] : undefined;
    if (fact && !rows.some((r) => r.lesson === fact.lesson)) rows.push({ symbol, name, ...fact });
  }
  return rows;
}
