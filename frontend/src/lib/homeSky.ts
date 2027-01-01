import type { Company, HoldingRow, MarketPulse, PositionRow, Quote } from '@/types/api';
import { formatList, toNumber } from './format';
import { dayIn, EXCHANGES, exchangeFor, isTrading } from './sessions';
import { aheadOfMarket, aheadSentence, companySentence, countSentence, daySentence, type MarketLine, type Star } from './sky';

/*
 * From broker holdings, paper positions, or 12 large companies to the stars on
 * Home (docs/DESIGN.md §9.1). Values come from the broker. Moves come from the
 * price feed, because most brokers don't send one. Everything about which day a
 * move belongs to is here, so Tuesday's jump is never added to Thursday.
 */

/** One thing somebody owns, in all their accounts together. */
export type Held = {
  symbol: string;
  /** What the broker calls it, for when nobody knows its name. */
  code: string;
  /** Worth now, in the currency of the page. Null without a price or an exchange rate. */
  value: number | null;
  /** How many shares or coins. */
  quantity: number | null;
  /** What it cost and what it has made since, both in its own currency. Null when the cost isn't known. */
  cost: number | null;
  profit: number | null;
  price: number | null;
  currency: string | null;
  /** The broker's own change for the day, in percent. */
  brokerMove: number | null;
};

export type HomeStar = Star & {
  price: number | null;
  currency: string | null;
  /** Percent since it was bought. */
  since: number | null;
  /** The trading day its move belongs to, as 2026-12-24. Null without a move. */
  day: string | null;
  /** The feed couldn't refresh this price. */
  old: boolean;
  /** When the feed last saw it trade. */
  asOf: string | null;
};

const byValue = (a: { value: number | null }, b: { value: number | null }) => (b.value ?? 0) - (a.value ?? 0);
/** The sum of the known ones, or null when none is. */
const sum = (values: (number | null)[]) => {
  const known = values.filter((v) => v !== null);
  return known.length ? known.reduce((total, v) => total + v, 0) : null;
};

/** Broker holdings, largest first. A share held in two accounts, or bought on both NSE and BSE, is one holding. */
export function heldReal(rows: HoldingRow[]): Held[] {
  const groups = new Map<string, Held[]>(); // each group is under its symbols and its ISINs, because not every broker sends an ISIN
  for (const row of rows) {
    const profit = toNumber(row.unrealized_pnl);
    const one: Held = {
      symbol: row.symbol, code: row.broker_symbol, value: toNumber(row.market_value_base), quantity: toNumber(row.quantity),
      cost: profit === null ? null : toNumber(row.invested), profit: row.invested === null ? null : profit,
      price: toNumber(row.last_price), currency: row.currency, brokerMove: toNumber(row.day_change_pct),
    };
    const keys = [row.symbol, ...(row.isin ? [row.isin] : [])];
    const same = keys.map((key) => groups.get(key)).find((group) => group) ?? [];
    same.push(one);
    keys.forEach((key) => groups.set(key, same));
  }
  return [...new Set(groups.values())].map((same) => {
    const all = [...same].sort(byValue);
    return {
      ...all[0], value: sum(all.map((h) => h.value)), quantity: sum(all.map((h) => h.quantity)),
      cost: sum(all.map((h) => h.cost)), profit: sum(all.map((h) => h.profit)),
      brokerMove: all.find((h) => h.brokerMove !== null)?.brokerMove ?? null,
    };
  }).sort(byValue);
}

/** Paper positions, largest first. Their money is already in the currency of the account. */
export function heldPaper(rows: PositionRow[]): Held[] {
  return rows.map((row): Held => {
    const profit = toNumber(row.unrealized_pnl);
    return {
      symbol: row.symbol, code: row.symbol.replace(/\.(NS|BO)$/, ''), value: toNumber(row.market_value), quantity: toNumber(row.quantity),
      cost: profit === null ? null : toNumber(row.cost_basis), profit,
      price: toNumber(row.last_price), currency: row.currency, brokerMove: null,
    };
  }).sort(byValue);
}

/** Where a symbol trades: an exchange's id, "crypto", or "other". */
const placeOf = (symbol: string): string => {
  const ex = exchangeFor(symbol);
  return ex === 'crypto' ? ex : ex?.id ?? 'other';
};
const exchange = (place: string) => EXCHANGES.find((ex) => ex.id === place);
const MARKETS: Record<string, 'in' | 'us'> = { nse: 'in', nyse: 'us' };
const PLACES: Record<string, string> = { in: 'nse', us: 'nyse' };

/** A quote's move and the day it was made on. Null when the feed is missing a part of it (its own percentage then says 0). */
function moveOf(symbol: string, quote?: Quote): { move: number; day: string } | null {
  const { regularMarketPrice: price, previousClose: before, regularMarketTime: time } = quote ?? {};
  if (!price || !before || !time) return null;
  return { move: (price / before - 1) * 100, day: dayIn(new Date(time * 1000), exchange(placeOf(symbol))?.tz ?? 'UTC') };
}

// What Yahoo gives no sector, grouped by what it is.
const KINDS = ['CRYPTOCURRENCY', 'ETF', 'MUTUALFUND'];

/**
 * Holdings as stars. `index` says when each market's index last traded. A share
 * that hasn't traded since an earlier day than its market has no move today.
 */
export function starsFrom(
  held: Held[], quotes: Record<string, Quote | undefined>, companies: Record<string, Company | undefined>, index: Record<string, string | null> = {},
): HomeStar[] {
  const latest = new Map<string, string>();
  const seen = (place: string, day: string) => { if (day > (latest.get(place) ?? '')) latest.set(place, day); };
  for (const [market, time] of Object.entries(index)) {
    if (time) seen(PLACES[market], dayIn(new Date(time), exchange(PLACES[market])?.tz));
  }
  const moves = held.map((h) => moveOf(h.symbol, quotes[h.symbol]));
  held.forEach((h, i) => { const m = moves[i]; if (m) seen(placeOf(h.symbol), m.day); });

  return held.map((h, i) => {
    const place = placeOf(h.symbol);
    const day = latest.get(place) ?? null;
    const own = moves[i];
    const move = own ? (own.day === day ? own.move : null) : day === null ? null : h.brokerMove;
    const quote = quotes[h.symbol];
    const company = companies[h.symbol];
    const kind = company?.kind ?? (place === 'crypto' ? 'CRYPTOCURRENCY' : '');
    const feedName = quote?.shortName && quote.shortName !== h.symbol ? quote.shortName : null;
    return {
      id: h.symbol, symbol: h.symbol, name: company?.name ?? feedName ?? h.code,
      sector: company?.sector ?? (KINDS.includes(kind) ? kind : null), industry: company?.industry ?? null,
      market: MARKETS[place] ?? null,
      value: h.value ?? 0, move, gain: move === null || h.value === null || move <= -100 ? null : h.value - h.value / (1 + move / 100),
      price: quote?.regularMarketPrice ?? h.price, currency: quote?.currency ?? h.currency,
      since: h.cost && h.profit !== null ? (h.profit / h.cost) * 100 : null,
      day: move === null ? null : day, old: Boolean(quote?.stale),
      asOf: quote?.regularMarketTime ? new Date(quote.regularMarketTime * 1000).toISOString() : null,
    };
  });
}

/** "Friday" for a day in the past week, "14 December" before that. */
function dayName(day: string, today: string): string {
  const ago = (Date.parse(today) - Date.parse(day)) / 86_400_000;
  return new Intl.DateTimeFormat('en-GB', ago < 7 ? { weekday: 'long', timeZone: 'UTC' } : { day: 'numeric', month: 'long', timeZone: 'UTC' })
    .format(new Date(day));
}

export type PageDay = {
  /** The name of a finished day. Undefined means today. */
  name: string | undefined;
  /** The stars that moved on that day, which the sentence and the day's total are about. */
  counted: HomeStar[];
  /** Markets that had no session on it, and the day each last traded. */
  older: { place: string; market: string; day: string }[];
  /** Coins aren't part of a finished day, because they never stop trading. */
  coinsLeftOut: boolean;
};

const PLACE_NAMES: Record<string, string> = { nse: 'Indian', nyse: 'US', lse: 'London', tse: 'Tokyo' };

/** Which day the page is about: today while a market trades and for the rest of the reader's day, then the day that finished. `index` is as in `starsFrom`. */
export function pageDay(stars: HomeStar[], now: Date, timeZone?: string, index: Record<string, string | null> = {}): PageDay {
  const today = dayIn(now, timeZone);
  const moved = stars.filter((s) => s.day !== null);
  const coins = moved.filter((s) => placeOf(s.symbol) === 'crypto');
  const sessions = new Map(moved.filter((s) => !coins.includes(s)).map((s) => [placeOf(s.symbol), s.day!]));
  const latest = [...sessions.values()].sort().at(-1);
  const live = latest === undefined || [...sessions].some(([place, day]) => {
    const ex = exchange(place);
    return day === today || (ex !== undefined && day === dayIn(now, ex.tz) && isTrading(ex, index[MARKETS[place]], now));
  });
  // After midnight in India, New York still trades on the date Mumbai finished on, so both are part of today.
  const isPart = (day: string) => day === latest || (live && day === today);
  return {
    name: live ? undefined : dayName(latest, today),
    counted: moved.filter((s) => (coins.includes(s) ? live : isPart(s.day!))),
    older: [...sessions].filter(([, day]) => !isPart(day)).map(([place, day]) => ({ place, market: PLACE_NAMES[place] ?? 'Some', day: dayName(day, today) })),
    coinsLeftOut: !live && coins.length > 0,
  };
}

/** What to call the day of one star's move. */
export const dayLabel = (star: HomeStar, day: PageDay): string => {
  const place = placeOf(star.symbol);
  return place === 'crypto' ? 'Today' : day.older.find((o) => o.place === place)?.day ?? day.name ?? 'Today';
};

const namesOf = (stars: HomeStar[]) => formatList(stars.map((s) => s.name));

/** What a reader should know about these moves: an earlier session, what isn't counted, and who is missing. */
export function moveNotes(stars: HomeStar[], day: PageDay, base: string): string[] {
  const when = day.name ?? 'today';
  const missing = stars.filter((s) => s.move === null);
  return [
    ...day.older.map((o) => `${o.market} prices are from ${o.day}, so they don’t count towards ${when}.`),
    day.coinsLeftOut && `Coins trade every day. Their moves are today’s, so they don’t count towards ${when}.`,
    stars.some((s) => s.move !== null && s.currency !== base) && 'Changes in the exchange rate aren’t part of these moves.',
    missing.length > 0 && missing.length < stars.length && `We don’t have ${when}’s move for ${namesOf(missing)}, so ${missing.length === 1 ? 'it isn’t' : 'they aren’t'} in the sky.`,
  ].filter((note) => note !== false);
}

/** A warning about the prices the feed couldn't refresh. Null when there are none. */
export function oldNote(stars: HomeStar[]): string | null {
  const old = stars.filter((s) => s.move !== null && s.old);
  return old.length ? `The price${old.length === 1 ? '' : 's'} of ${namesOf(old)} may be out of date.` : null;
}

/** What the day did to these stars, in money and as a share of the `total` that is on the page. */
export function dayChange(stars: HomeStar[], total: number): { amount: number; pct: number } | null {
  const amount = sum(stars.map((s) => s.gain));
  return amount === null ? null : { amount, pct: total > amount ? (amount / (total - amount)) * 100 : 0 };
}

/** The index a market is judged by. */
const INDEX = { in: { symbol: '^NSEI', name: 'NIFTY 50' }, us: { symbol: '^GSPC', name: 'S&P 500' } };
const indexOf = (pulse: MarketPulse) => pulse.indices.find((row) => row.symbol === INDEX[pulse.market].symbol);
const dayOf = (market: string, stars: HomeStar[]) => stars.find((s) => s.market === market && s.day !== null)?.day;

/** When each market's index last traded, for `starsFrom`. */
export const indexTimes = (pulses: (MarketPulse | undefined)[]): Record<string, string | null> =>
  Object.fromEntries(pulses.flatMap((p) => (p ? [[p.market, indexOf(p)?.as_of ?? null]] : [])));

/** The markets the stars are in. One is left out when its index is from another day than they are. */
export function marketLines(pulses: (MarketPulse | undefined)[], stars: HomeStar[]): MarketLine[] {
  return pulses.flatMap((pulse) => {
    if (!pulse) return [];
    const row = indexOf(pulse);
    if (!row?.as_of) return [];
    const day = dayIn(new Date(row.as_of), exchange(PLACES[pulse.market])?.tz);
    return day === dayOf(pulse.market, stars) ? [{ id: pulse.market, name: INDEX[pulse.market].name, move: row.change_pct }] : [];
  });
}

const company = (symbol: string, name: string, sector: string, industry: string | null = null) => ({ symbol, name, kind: 'EQUITY', sector, industry });
/** The stars of someone who owns nothing yet: 12 large companies, with Yahoo's sectors. */
export const LARGE: Record<'in' | 'us', (Company & { symbol: string })[]> = {
  in: [
    company('RELIANCE.NS', 'Reliance', 'Energy'), company('HDFCBANK.NS', 'HDFC Bank', 'Financial Services', 'Banks'),
    company('BHARTIARTL.NS', 'Airtel', 'Communication Services'), company('TCS.NS', 'TCS', 'Technology'),
    company('ICICIBANK.NS', 'ICICI Bank', 'Financial Services', 'Banks'), company('SBIN.NS', 'SBI', 'Financial Services', 'Banks'),
    company('INFY.NS', 'Infosys', 'Technology'), company('BAJFINANCE.NS', 'Bajaj Finance', 'Financial Services', 'Credit Services'),
    company('HINDUNILVR.NS', 'Hindustan Unilever', 'Consumer Defensive'), company('LT.NS', 'L&T', 'Industrials'),
    company('ITC.NS', 'ITC', 'Consumer Defensive'), company('SUNPHARMA.NS', 'Sun Pharma', 'Healthcare'),
  ],
  us: [
    company('AAPL', 'Apple', 'Technology'), company('MSFT', 'Microsoft', 'Technology'), company('NVDA', 'Nvidia', 'Technology'),
    company('GOOGL', 'Alphabet', 'Communication Services'), company('META', 'Meta', 'Communication Services'),
    company('AMZN', 'Amazon', 'Consumer Cyclical'), company('TSLA', 'Tesla', 'Consumer Cyclical'),
    company('JPM', 'JPMorgan', 'Financial Services', 'Banks'), company('V', 'Visa', 'Financial Services', 'Credit Services'),
    company('WMT', 'Walmart', 'Consumer Defensive'), company('LLY', 'Eli Lilly', 'Healthcare'), company('XOM', 'Exxon Mobil', 'Energy'),
  ],
};

/** Large companies as stars. Nobody owns these, so a star is as large as the money traded in it that day. That grows all day, so their rows go by the list instead. */
export function companyStars(market: 'in' | 'us', quotes: Record<string, Quote | undefined>, index?: Record<string, string | null>): HomeStar[] {
  const held = LARGE[market].map(({ symbol, name }): Held => {
    const { regularMarketPrice: price, regularMarketVolume: volume } = quotes[symbol] ?? {};
    return { symbol, code: name, value: price && volume ? price * volume : null, quantity: null, cost: null, profit: null, price: null, currency: null, brokerMove: null };
  });
  return starsFrom(held, quotes, Object.fromEntries(LARGE[market].map((c) => [c.symbol, c])), index).map((star, i, all) => ({ ...star, rank: all.length - i }));
}

/** The sentence at the top of Home. With `noRate` it gives no amount, because some of the money would be missing from it. */
export function homeSentence(kind: 'real' | 'paper' | 'companies', { stars, day, currency, markets, noRate = false }: {
  stars: HomeStar[]; day: PageDay; currency: string; markets: MarketLine[]; noRate?: boolean;
}): string {
  const { counted, name } = day;
  const owned = { held: stars.length, paper: kind === 'paper' };
  const rising = counted.filter((s) => (s.move ?? 0) > 0).length;
  const said = kind === 'companies' ? companySentence(counted, name)
    : !noRate ? daySentence(counted, currency, name, kind === 'paper')
    : aheadSentence(aheadOfMarket(stars, markets), marketWords(markets), owned) ?? countSentence(rising, counted.length, name ? 'up' : 'up today', owned);
  return said ?? 'We don’t know how today went yet.';
}

/** What the stars are compared with, in a sentence. */
export const marketWords = (markets: MarketLine[]) => (markets.length === 1 ? markets[0].name : 'their own market');
