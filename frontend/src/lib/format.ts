/**
 * Number and money formatting. One place, so every screen agrees.
 * INR uses Indian digit grouping (10,00,000); everything else en-US grouping.
 */

const MINUS = '−';

/** What a missing number says (RULES §8). Never a dash and never 0, which would read as a value. */
export const UNAVAILABLE = 'Unavailable';

function locale(currency?: string) {
  return currency === 'INR' ? 'en-IN' : 'en-US';
}

export function toNumber(value: number | string | null | undefined): number | null {
  if (value === null || value === undefined || value === '') return null;
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? n : null;
}

/** Decimals a price needs: cents from 1 up, four meaningful digits below 1, so a small coin never reads 0.00. */
export function priceDigits(price: number): number {
  const n = Math.abs(price);
  return n === 0 || n >= 1 ? 2 : Math.min(8, 3 - Math.floor(Math.log10(n)));
}

/** Currencies some exchanges quote in hundredths, such as pence in London, and the one a person reads. */
export const HUNDREDTHS: Record<string, string> = { GBp: 'GBP', GBX: 'GBP', ZAc: 'ZAR', ILA: 'ILS' };

/** ₹2,914.50 / $231.40 / $0.00000194. A missing value says so in words, and an unknown currency (null) has no symbol. */
export function formatMoney(value: number | string | null | undefined, currency: string | null = 'USD', digits?: number): string {
  const n = toNumber(value);
  if (n === null) return UNAVAILABLE;
  if (currency && HUNDREDTHS[currency]) return formatMoney(n / 100, HUNDREDTHS[currency], digits);
  const most = digits ?? priceDigits(n);
  if (currency === null) return formatNumber(n, most);
  try {
    const s = new Intl.NumberFormat(locale(currency), {
      style: 'currency', currency, minimumFractionDigits: digits ?? 2, maximumFractionDigits: most,
    }).format(Math.abs(n));
    return n < 0 ? `${MINUS}${s}` : s;
  } catch {
    return `${formatNumber(n, most)} ${currency}`;
  }
}

export function formatNumber(value: number | string | null | undefined, digits = 2, currency?: string): string {
  const n = toNumber(value);
  if (n === null) return UNAVAILABLE;
  const s = new Intl.NumberFormat(locale(currency), {
    minimumFractionDigits: digits, maximumFractionDigits: digits,
  }).format(Math.abs(n));
  return n < 0 ? `${MINUS}${s}` : s;
}

/** A quantity with every decimal it has: 5 / 0.12345678. */
export function formatQuantity(value: number | string | null | undefined): string {
  const n = toNumber(value);
  return n === null ? UNAVAILABLE : new Intl.NumberFormat('en-US', { maximumFractionDigits: 8 }).format(n);
}

/** A number whose sign is the point, such as a score: +0.42 / −0.31 / 0.00. */
export function formatSigned(value: number | string | null | undefined, digits = 2): string {
  const n = toNumber(value);
  if (n === null) return UNAVAILABLE;
  const s = Math.abs(n).toFixed(digits);
  const dir = direction(n, digits);
  return dir === 'up' ? `+${s}` : dir === 'down' ? `${MINUS}${s}` : s;
}

/** Always signed: +1.33% / −0.42% / 0.00%. */
export function formatPct(value: number | string | null | undefined, digits = 2): string {
  return toNumber(value) === null ? UNAVAILABLE : `${formatSigned(value, digits)}%`;
}

/** A size or a share in percent, where a plus would be noise: 39.0%. */
export function formatShare(value: number | string | null | undefined, digits = 1): string {
  return toNumber(value) === null ? UNAVAILABLE : `${formatNumber(value, digits)}%`;
}

/** Signed money change: +₹38.20 / −$1.10. */
export function formatSignedMoney(value: number | string | null | undefined, currency: string | null = 'USD', digits = 2): string {
  const n = toNumber(value);
  if (n === null) return UNAVAILABLE;
  const s = formatMoney(Math.abs(n), currency, digits);
  const dir = direction(n, digits);
  return dir === 'up' ? `+${s}` : dir === 'down' ? `${MINUS}${s}` : s;
}

/** Dollars in words: $14.41, $640,592, $2.5 million, $72.3 billion, $1.09 trillion. */
export function formatDollars(n: number): string {
  if (n < 999_999.5) return formatMoney(n, 'USD', n < 100 ? 2 : 0);
  const [size, word, digits] = n < 999_950_000 ? [1e6, 'million', 1] as const : n < 999_950_000_000 ? [1e9, 'billion', 1] as const : [1e12, 'trillion', 2] as const;
  return `$${Number((n / size).toFixed(digits))} ${word}`;
}

/** Indian amounts in words, given in crore: ₹94,017 crore, and ₹1.18 lakh crore from 1,00,000 crore up. No sign, because the words around it say which way. */
export function formatCrore(crore: number): string {
  const n = Math.abs(crore);
  return n < 99_999.5 ? `${formatMoney(n, 'INR', 0)} crore` : `${formatMoney(n / 100_000, 'INR', 2)} lakh crore`;
}

/** Names in a sentence: "A, B, and C". More than `max` end in "and 3 more". */
export function formatList(names: string[], max = 4): string {
  const shown = names.length > max + 1 ? [...names.slice(0, max), `${names.length - max} more`] : names;
  return new Intl.ListFormat('en-US', { type: 'conjunction' }).format(shown);
}

/** Compact large numbers: 1.2K, 3.4M, 5.6B. */
export function formatCompact(value: number | string | null | undefined): string {
  const n = toNumber(value);
  if (n === null) return UNAVAILABLE;
  return new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(n);
}

/**
 * Direction of a change as it will be displayed: anything that rounds to zero
 * at `digits` places is flat, so "−0.00%" never shows as a red loss.
 */
export function direction(value: number | string | null | undefined, digits = 2): 'up' | 'down' | 'flat' {
  const n = toNumber(value);
  if (n === null || Math.abs(n) < 0.5 * 10 ** -digits) return 'flat';
  return n > 0 ? 'up' : 'down';
}

/** "3 Nov, 14:05", with the year when it isn't this one. `timeZone` is for tests. */
export function formatDateTime(iso: string, now = new Date(), timeZone?: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const year = (t: Date) => new Intl.DateTimeFormat('en-US', { year: 'numeric', timeZone }).format(t);
  const sameYear = year(d) === year(now);
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric', month: 'short', ...(sameYear ? {} : { year: 'numeric' }),
    hour: '2-digit', minute: '2-digit', hour12: false, timeZone,
  }).format(d);
}

const DAY = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

/** "22 Dec 2026" for the API's 2026-12-22. A day has no time zone, so it never shifts. */
export function formatDay(day: string): string {
  const d = new Date(day);
  return Number.isNaN(d.getTime()) ? day : DAY.format(d);
}

const LONG_DAY = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });
const LONG_DATE = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

/** "30 September", or "30 September 2008" with the year. */
export const formatLongDay = (day: string | number | Date, year = false) => (year ? LONG_DATE : LONG_DAY).format(new Date(day));

const MONTH = {
  long: new Intl.DateTimeFormat('en-GB', { month: 'long', timeZone: 'UTC' }),
  short: new Intl.DateTimeFormat('en-GB', { month: 'short', timeZone: 'UTC' }),
};

/** "September", or "Apr" when it's short. */
export const formatMonth = (day: string | number | Date, length: 'long' | 'short' = 'long') => MONTH[length].format(new Date(day));

export type Recency = 'Today' | 'Yesterday' | 'Previous 7 days' | 'Older';

/** Which sidebar group a chat falls in, by calendar day in local time. */
export function recencyGroup(iso: string, now = new Date()): Recency {
  const day = (t: Date) => new Date(t.getFullYear(), t.getMonth(), t.getDate()).getTime();
  const days = Math.round((day(now) - day(new Date(iso))) / 86_400_000);
  return days <= 0 ? 'Today' : days === 1 ? 'Yesterday' : days < 7 ? 'Previous 7 days' : 'Older';
}

/** Elapsed time: "8s" under a minute, then "1m 05s". */
export function formatDuration(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  return s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, '0')}s`;
}

export function timeAgo(iso: string | number | Date): string {
  const t = new Date(iso).getTime();
  if (!Number.isFinite(t)) return '';
  const s = Math.max(0, Math.round((Date.now() - t) / 1000));
  if (s < 60) return 'just now';
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 48) return `${h}h ago`;
  return `${Math.round(h / 24)}d ago`;
}
