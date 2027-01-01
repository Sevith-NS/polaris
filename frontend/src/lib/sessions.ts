/**
 * Regular trading hours, evaluated in each exchange's own time zone.
 * Holidays and half-days are not modelled yet, so `isTrading` also asks when
 * the exchange's index last traded.
 */
export type Exchange = { id: string; name: string; tz: string; open: [number, number]; close: [number, number]; days: number[] };

export const EXCHANGES: Exchange[] = [
  { id: 'nse', name: 'NSE', tz: 'Asia/Kolkata', open: [9, 15], close: [15, 30], days: [1, 2, 3, 4, 5] },
  { id: 'nyse', name: 'NYSE', tz: 'America/New_York', open: [9, 30], close: [16, 0], days: [1, 2, 3, 4, 5] },
  { id: 'lse', name: 'LSE', tz: 'Europe/London', open: [8, 0], close: [16, 30], days: [1, 2, 3, 4, 5] },
  { id: 'tse', name: 'Tokyo', tz: 'Asia/Tokyo', open: [9, 0], close: [15, 30], days: [1, 2, 3, 4, 5] },
];

function partsIn(tz: string, now: Date) {
  const f = new Intl.DateTimeFormat('en-US', { timeZone: tz, weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' });
  const p = Object.fromEntries(f.formatToParts(now).map((x) => [x.type, x.value]));
  const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday);
  return { day, minutes: Number(p.hour) * 60 + Number(p.minute) };
}

export function sessionState(ex: Exchange, now = new Date()): { open: boolean; label: string } {
  const { day, minutes } = partsIn(ex.tz, now);
  const o = ex.open[0] * 60 + ex.open[1];
  const c = ex.close[0] * 60 + ex.close[1];
  const fmt = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  if (ex.days.includes(day) && minutes >= o && minutes < c) return { open: true, label: `Closes ${fmt(c)} local` };
  if (ex.days.includes(day) && minutes < o) return { open: false, label: `Opens ${fmt(o)} local` };
  // After the close or on a non-trading day: name the next session's day.
  const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const next = [1, 2, 3, 4, 5, 6, 7].map((k) => (day + k) % 7).find((d) => ex.days.includes(d));
  return { open: false, label: next === undefined ? 'Closed' : `Opens ${names[next]} ${fmt(o)} local` };
}

const calendars = new Map<string | undefined, Intl.DateTimeFormat>(); // making one is slow, and a page can hold 250 stars
/** The calendar day it is at `at` in `timeZone`, or where the reader is without one. */
export function dayIn(at: Date, timeZone?: string): string {
  const calendar = calendars.get(timeZone) ?? new Intl.DateTimeFormat('en-US', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' });
  calendars.set(timeZone, calendar);
  const { year, month, day } = Object.fromEntries(calendar.formatToParts(at).map((p) => [p.type, p.value]));
  return `${year}-${month}-${day}`;
}

const QUIET_MS = 30 * 60_000; // as long as the API waits before it calls a market shut (flint_api/routers/ledger.py)
/** Whether an exchange trades now: by its usual hours, unless its index has been quiet for half an hour, as on a holiday or after an early close. */
export const isTrading = (ex: Exchange, lastTrade: string | null | undefined, now: Date): boolean =>
  sessionState(ex, now).open && (!lastTrade || now.getTime() - Date.parse(lastTrade) < QUIET_MS);

/** "NSE is open", from its usual hours and when its index last traded. Null when nobody knows. */
export function sessionWords(ex: Exchange, lastTrade: string | null | undefined, now: Date): string | null {
  if (!sessionState(ex, now).open) return `${ex.name} is closed`;
  if (!lastTrade) return null;
  if (isTrading(ex, lastTrade, now)) return `${ex.name} is open`;
  return dayIn(new Date(lastTrade), ex.tz) === dayIn(now, ex.tz) ? `${ex.name} hasn’t traded for a while` : `${ex.name} has no trades yet today`;
}

/** Best guess of a symbol's exchange from its Yahoo suffix. */
export function exchangeFor(symbol: string): Exchange | 'crypto' | null {
  const s = symbol.toUpperCase();
  if (/-(USD|USDT|INR|EUR)$/.test(s)) return 'crypto';
  if (s.endsWith('.NS') || s.endsWith('.BO')) return EXCHANGES[0];
  if (s.endsWith('.L')) return EXCHANGES[2];
  if (s.endsWith('.T')) return EXCHANGES[3];
  if (s.includes('=X') || s.includes('=F') || s.startsWith('^')) return null;
  if (!s.includes('.')) return EXCHANGES[1];
  return null;
}

/**
 * The market line beside one stock's price. `tradedAt` is when the stock last traded, in seconds. With no price from
 * today it isn't called open, as on a holiday. A stock can be quiet for hours, so only the day counts.
 */
export function stockSession(symbol: string, tradedAt: number | null | undefined, now: Date): { open: boolean; text: string } | null {
  const ex = exchangeFor(symbol);
  if (!ex) return null;
  if (ex === 'crypto') return { open: true, text: 'Trading 24/7' };
  if (!sessionState(ex, now).open) return { open: false, text: `${ex.name} closed` };
  const today = !tradedAt || dayIn(new Date(tradedAt * 1000), ex.tz) === dayIn(now, ex.tz);
  return today ? { open: true, text: `${ex.name} open` } : { open: false, text: 'No price yet today' };
}

/** The exchanges (by id) these symbols trade on. Empty when one of them trades all the time, or at hours not known here. */
export function exchangesOf(symbols: string[]): string[] {
  const found = symbols.map(exchangeFor);
  return found.some((ex) => ex === null || ex === 'crypto') ? [] : [...new Set((found as Exchange[]).map((ex) => ex.id))];
}

/** Whether every one of these exchanges is shut, so nothing on them can have a new price. False when there are none. */
export function allClosed(ids: string[], now = new Date()): boolean {
  const known = EXCHANGES.filter((ex) => ids.includes(ex.id));
  return ids.length > 0 && known.length === ids.length && known.every((ex) => !sessionState(ex, now).open);
}
