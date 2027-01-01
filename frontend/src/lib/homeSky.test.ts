import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  companyStars, dayChange, dayLabel, heldPaper, heldReal, homeSentence, LARGE, marketLines, moveNotes, oldNote, pageDay, starsFrom, type Held, type HomeStar,
} from './homeSky';
import { sectorsOf } from './sky';
import type { HoldingRow, MarketPulse, PositionRow, Quote } from '../types/api';

const at = (iso: string) => Date.parse(iso) / 1000;
// A Thursday. India trades from 09:15 to 15:30 (UTC+5:30), New York from 09:30 to 16:00 (UTC−5).
const THU_NOON = new Date('2026-12-24T06:30:00Z'); // 12:00 in Mumbai, 01:30 in New York
const IN_THU = at('2026-12-24T06:25:00Z');
const IN_WED = at('2026-12-23T10:00:00Z');
const US_WED = at('2026-12-23T21:00:00Z'); // the close, 02:30 on Thursday in Mumbai
const US_THU = at('2026-12-24T17:00:00Z');
const MUMBAI = 'Asia/Kolkata';

const quote = (symbol: string, price: number, before: number | undefined, time: number | undefined, more: Partial<Quote> = {}): Quote => ({
  symbol, shortName: `${symbol} LTD`, currency: symbol.endsWith('.NS') ? 'INR' : 'USD', regularMarketPrice: price, previousClose: before,
  regularMarketChangePercent: before ? (price / before - 1) * 100 : 0, regularMarketTime: time, ...more,
});
const held = (symbol: string, value: number | null, more: Partial<Held> = {}): Held => ({
  symbol, code: symbol.replace('.NS', ''), value, quantity: 1, cost: null, profit: null, price: null, currency: 'INR', brokerMove: null, ...more,
});
const holding = (symbol: string, more: Partial<HoldingRow> = {}): HoldingRow => ({
  symbol, broker_symbol: symbol.replace(/\.(NS|BO)$/, ''), exchange: 'NSE', isin: null, quantity: '10', currency: 'INR', avg_price: '80', last_price: '100',
  market_value: '1000', invested: '800', unrealized_pnl: '200', unrealized_pnl_pct: '25', day_change_pct: null, fx_rate: '1', market_value_base: '1000',
  price_unavailable: false, margin_funded_quantity: null, ...more,
});
const near = (actual: number | null | undefined, expected: number) => assert.ok(Math.abs((actual ?? NaN) - expected) < 0.005, `${actual} is not ${expected}`);

/* What someone owns, from every account. */

test('the same share in two accounts is one holding', () => {
  const [one, ...rest] = heldReal([holding('TCS.NS'), holding('TCS.NS', { market_value_base: '500', invested: '700', unrealized_pnl: '-200' })]);
  assert.deepEqual(rest, []);
  assert.deepEqual([one.value, one.quantity, one.cost, one.profit], [1500, 20, 1500, 0]);
});

test('one company bought on NSE and on BSE is one holding too, under the larger one’s symbol', () => {
  const both = heldReal([holding('TCS.BO', { isin: 'INE467B01029' }), holding('TCS.NS', { isin: 'INE467B01029', market_value_base: '9000' })]);
  assert.deepEqual(both.map((h) => [h.symbol, h.value]), [['TCS.NS', 10000]]);
});

test('a share is one holding when only one broker sends its ISIN, or when two brokers send different ones', () => {
  const lone = heldReal([holding('TCS.NS', { isin: 'INE467B01029' }), holding('TCS.NS')]);
  assert.deepEqual(lone.map((h) => [h.symbol, h.value]), [['TCS.NS', 2000]]);
  // A split gives a company a new ISIN, and brokers don't all change on the same day.
  const split = heldReal([holding('TCS.NS', { isin: 'INE467B01029' }), holding('TCS.NS', { isin: 'INE467B01037' }), holding('TCS.BO', { isin: 'INE467B01037' })]);
  assert.deepEqual(split.map((h) => [h.symbol, h.value]), [['TCS.NS', 3000]]);
});

test('a holding without a price or an exchange rate has no value, and that isn’t zero', () => {
  const [newco, apple] = heldReal([
    holding('NEWCO.NS', { market_value: null, market_value_base: null, last_price: null, unrealized_pnl: null, price_unavailable: true }),
    holding('AAPL', { currency: 'USD', fx_rate: null, market_value_base: null }),
  ]);
  assert.deepEqual([newco.value, newco.price, newco.profit, newco.cost], [null, null, null, null]);
  assert.deepEqual([apple.value, apple.price], [null, 100]);
});

test('what a coin cost isn’t known, so there is no profit to show', () => {
  const [coin] = heldReal([holding('BTC-USD', { invested: null, unrealized_pnl: null, avg_price: null })]);
  assert.deepEqual([coin.cost, coin.profit], [null, null]);
  assert.equal(heldReal([holding('BTC-USD', { invested: null, unrealized_pnl: '200' })])[0].profit, null);
});

test('paper positions are read the same way', () => {
  const row: PositionRow = {
    symbol: 'AAPL', quantity: '12', currency: 'USD', avg_cost: '18000', cost_basis: '216000', realized_pnl: '0', last_price: '231.4', fx_rate: '85',
    market_value: '236028', unrealized_pnl: '20028', price_unavailable: false,
  };
  assert.deepEqual(heldPaper([row]), [held('AAPL', 236028, { quantity: 12, cost: 216000, profit: 20028, price: 231.4, currency: 'USD' })]);
  assert.equal(heldPaper([{ ...row, market_value: null, unrealized_pnl: null, last_price: null }])[0].value, null);
  assert.equal(heldPaper([{ ...row, symbol: 'TCS.NS' }])[0].code, 'TCS');
});

test('the broker’s own change comes from whichever account sends one', () => {
  assert.equal(heldReal([holding('TCS.NS', { market_value_base: '9000' }), holding('TCS.NS', { day_change_pct: '1.4' })])[0].brokerMove, 1.4);
});

/* Today's move. */

const star = (h: Held, q?: Quote, index: Record<string, string | null> = {}) => starsFrom([h], q ? { [h.symbol]: q } : {}, {}, index)[0];

test('a star’s move is measured from the last close, in percent and in money', () => {
  const s = star(held('TCS.NS', 1020), quote('TCS.NS', 102, 100, IN_THU));
  near(s.move, 2);
  near(s.gain, 20);
  assert.deepEqual([s.market, s.price, s.day], ['in', 102, '2026-12-24']);
});

test('without the close before it there is no move, though the feed says 0', () => {
  const s = star(held('TCS.NS', 1000), quote('TCS.NS', 100, undefined, IN_THU));
  assert.deepEqual([s.move, s.gain, s.day], [null, null, null]);
});

test('without the time of a trade there is no move, because nobody knows which day it was', () => {
  assert.deepEqual(star(held('TCS.NS', 1000), quote('TCS.NS', 102, 100, undefined), { in: '2026-12-24T06:25:00Z' }).move, null);
});

test('a share that lost everything has a move but no amount, because what it was worth before can’t be worked back', () => {
  const s = star(held('TCS.NS', 0), { ...quote('TCS.NS', 1e-15, 100, IN_THU) });
  assert.deepEqual([Math.round(s.move!), s.gain], [-100, null]);
});

test('a move without a value has no money beside it', () => {
  const s = star(held('AAPL', null), quote('AAPL', 101, 100, US_THU));
  near(s.move, 1);
  assert.deepEqual([s.gain, s.value], [null, 0]);
});

test('a share that hasn’t traded since an earlier day has no move, however large its last one was', () => {
  const quotes = { 'TCS.NS': quote('TCS.NS', 102, 100, IN_THU), 'THIN.NS': quote('THIN.NS', 120, 100, IN_WED) };
  assert.deepEqual(starsFrom([held('TCS.NS', 1000), held('THIN.NS', 1000)], quotes, {}).map((s) => [s.symbol, s.move !== null]), [['TCS.NS', true], ['THIN.NS', false]]);
});

test('the index says which day its market is on, even when nothing you own has traded yet', () => {
  assert.equal(star(held('THIN.NS', 1000), quote('THIN.NS', 120, 100, IN_WED), { in: '2026-12-24T06:25:00Z' }).move, null);
  near(star(held('THIN.NS', 1000), quote('THIN.NS', 120, 100, IN_WED), { in: null }).move, 20);
});

test('New York’s day is New York’s, so its close isn’t moved to the next day in India', () => {
  assert.equal(star(held('AAPL', 1000), quote('AAPL', 101, 100, US_WED)).day, '2026-12-23');
});

test('the broker’s own change fills in for a missing quote, but only for a day that is known', () => {
  const known = star(held('SME.NS', 1000, { brokerMove: 4 }), undefined, { in: '2026-12-24T06:25:00Z' });
  assert.deepEqual([known.move, known.day], [4, '2026-12-24']);
  assert.equal(star(held('SME.NS', 1000, { brokerMove: 4 })).move, null);
});

test('a price the feed couldn’t refresh is marked, with when it was last right', () => {
  const s = star(held('TCS.NS', 1000), quote('TCS.NS', 102, 100, IN_THU, { stale: true }));
  assert.deepEqual([s.old, s.asOf], [true, '2026-12-24T06:25:00.000Z']);
  assert.equal(star(held('TCS.NS', 1000)).asOf, null);
  assert.equal(star(held('TCS.NS', 1000), quote('TCS.NS', 102, 100, IN_THU)).old, false);
});

test('a star is called by its company’s name, or else the feed’s, or else the broker’s', () => {
  const tcs = { name: 'TCS', kind: 'EQUITY', sector: 'Technology', industry: 'Information Technology Services' };
  const [a, b, c] = starsFrom([held('TCS.NS', 3), held('INFY.NS', 2), held('SGB29.NS', 1)], { 'INFY.NS': quote('INFY.NS', 1, 1, IN_THU) }, { 'TCS.NS': tcs });
  assert.deepEqual([a.name, b.name, c.name], ['TCS', 'INFY.NS LTD', 'SGB29']);
  assert.deepEqual([a.sector, b.sector], ['Technology', null]);
  assert.equal(starsFrom([held('TCS.NS', 3)], { 'TCS.NS': quote('TCS.NS', 1, 1, IN_THU) }, { 'TCS.NS': tcs })[0].name, 'TCS');
  assert.equal(star(held('SME.NS', 1), quote('SME.NS', 1, 1, IN_THU, { shortName: 'SME.NS' })).name, 'SME'); // the feed knows no name
});

test('coins and funds have no sector, so they’re grouped by what they are', () => {
  const kinds = { 'BTC-USD': { name: 'Bitcoin', kind: 'CRYPTOCURRENCY', sector: null, industry: null }, SPY: { name: 'SPDR S&P 500', kind: 'ETF', sector: null, industry: null } };
  assert.deepEqual(starsFrom([held('BTC-USD', 2), held('SPY', 1)], {}, kinds).map((s) => [s.sector, s.market]), [['CRYPTOCURRENCY', null], ['ETF', 'us']]);
  const newco = { name: 'Newco', kind: 'EQUITY', sector: null, industry: null }; // a share is not a kind of its own
  assert.equal(starsFrom([held('NEWCO.NS', 1)], {}, { 'NEWCO.NS': newco })[0].sector, null);
});

test('since you bought is measured from what it cost', () => {
  near(star(held('TCS.NS', 1000, { cost: 800, profit: 200 })).since, 25);
  assert.equal(star(held('TCS.NS', 1000)).since, null);
});

/* Which day the page is about. */

const moved = (symbol: string, day: string, move = 1, value = 1000): HomeStar => ({
  id: symbol, symbol, name: symbol, sector: null, industry: null, market: symbol.endsWith('.NS') ? 'in' : symbol.includes('-') ? null : 'us',
  value, move, gain: value - value / (1 + move / 100), price: 1, currency: 'INR', since: null, day, old: false, asOf: null,
});
const india = moved('TCS.NS', '2026-12-24');
const symbolsOf = (stars: HomeStar[]) => stars.map((s) => s.symbol);

test('while a market trades, the day is today', () => {
  const day = pageDay([india], THU_NOON, MUMBAI);
  assert.equal(day.name, undefined);
  assert.deepEqual(day.older, []);
});

test('after the close it’s still today until the reader’s day ends, and then it has a name', () => {
  assert.equal(pageDay([india], new Date('2026-12-24T17:00:00Z'), MUMBAI).name, undefined); // 22:30
  assert.equal(pageDay([india], new Date('2026-12-24T20:00:00Z'), MUMBAI).name, 'Thursday'); // 01:30 on Friday
  assert.equal(pageDay([india], new Date('2026-12-26T06:00:00Z'), MUMBAI).name, 'Thursday'); // Saturday, after a holiday
});

test('after New York closes early, the day has finished though its usual hours haven’t', () => {
  const both = [india, moved('AAPL', '2026-12-24')];
  const night = new Date('2026-12-24T18:45:00Z'); // 00:15 on Friday in Mumbai, 13:45 in New York, which closed at 13:00
  assert.equal(pageDay(both, night, MUMBAI, { us: '2026-12-24T18:00:00Z' }).name, 'Thursday');
  assert.equal(pageDay(both, night, MUMBAI, { us: '2026-12-24T18:40:00Z' }).name, undefined); // an ordinary day
});

test('late at night in India, New York is still trading, so it’s today', () => {
  const both = [india, moved('AAPL', '2026-12-24')];
  const late = pageDay(both, new Date('2026-12-24T20:00:00Z'), MUMBAI); // 15:00 in New York
  assert.deepEqual([late.name, symbolsOf(late.counted), late.older], [undefined, ['TCS.NS', 'AAPL'], []]);
  assert.equal(pageDay(both, new Date('2026-12-24T21:30:00Z'), MUMBAI).name, 'Thursday'); // 16:30 in New York, 03:00 on Friday in Mumbai
});

test('a market that hasn’t traded today is named, and its last move isn’t added to today’s', () => {
  const day = pageDay([india, moved('AAPL', '2026-12-23'), moved('BTC-USD', '2026-12-24')], THU_NOON, MUMBAI);
  assert.deepEqual([day.name, day.coinsLeftOut], [undefined, false]);
  assert.deepEqual(day.older, [{ place: 'nyse', market: 'US', day: 'Wednesday' }]);
  assert.deepEqual(symbolsOf(day.counted), ['TCS.NS', 'BTC-USD']);
});

test('a finished day is only about the markets that traded on it', () => {
  const day = pageDay([moved('TCS.NS', '2026-12-17'), moved('AAPL', '2026-12-18')], new Date('2026-12-19T06:30:00Z'), MUMBAI); // Mumbai had Friday off
  assert.deepEqual([day.name, symbolsOf(day.counted)], ['Friday', ['AAPL']]);
  assert.deepEqual(day.older, [{ place: 'nse', market: 'Indian', day: 'Thursday' }]);
});

test('in New York, today’s session still counts after Mumbai has opened on the next day', () => {
  const both = [moved('TCS.NS', '2026-12-18'), moved('AAPL', '2026-12-17')];
  const evening = pageDay(both, new Date('2026-12-18T04:00:00Z'), 'America/New_York'); // 23:00 on Thursday
  assert.deepEqual([evening.name, symbolsOf(evening.counted), evening.older], [undefined, ['TCS.NS', 'AAPL'], []]);
  const night = pageDay(both, new Date('2026-12-18T05:30:00Z'), 'America/New_York'); // 00:30 on Friday
  assert.deepEqual([night.name, symbolsOf(night.counted), night.older.map((o) => o.day)], [undefined, ['TCS.NS'], ['Thursday']]);
});

test('a finished day leaves coins out, because they never stop', () => {
  const stars = [india, moved('BTC-USD', '2026-12-26')];
  const saturday = pageDay(stars, new Date('2026-12-26T06:00:00Z'), MUMBAI);
  assert.deepEqual([saturday.name, symbolsOf(saturday.counted), saturday.coinsLeftOut], ['Thursday', ['TCS.NS'], true]);
  const trading = pageDay([india, moved('BTC-USD', '2026-12-24')], THU_NOON, MUMBAI);
  assert.deepEqual([symbolsOf(trading.counted), trading.coinsLeftOut], [['TCS.NS', 'BTC-USD'], false]);
});

test('with nothing but coins it’s always today', () => {
  const day = pageDay([moved('BTC-USD', '2026-12-26')], new Date('2026-12-26T06:00:00Z'), MUMBAI);
  assert.deepEqual([day.name, symbolsOf(day.counted), day.coinsLeftOut], [undefined, ['BTC-USD'], false]);
});

test('a day more than a week ago gets its date, and stars without a move are never counted', () => {
  assert.equal(pageDay([moved('TCS.NS', '2026-12-18')], THU_NOON, MUMBAI).name, 'Friday');
  assert.equal(pageDay([moved('TCS.NS', '2026-12-17')], THU_NOON, MUMBAI).name, '17 December'); // today is a Thursday too
  const day = pageDay([india, { ...moved('THIN.NS', ''), move: null, gain: null, day: null }], THU_NOON, MUMBAI);
  assert.deepEqual(symbolsOf(day.counted), ['TCS.NS']);
  assert.deepEqual(pageDay([], THU_NOON, MUMBAI), { name: undefined, counted: [], older: [], coinsLeftOut: false });
});

test('the day’s change is money, and a share of what the whole total started from', () => {
  const tcs = moved('TCS.NS', '2026-12-24', 10, 1100);
  near(dayChange([tcs, moved('INFY.NS', '2026-12-24', -10, 900)], 2000)?.amount, 0);
  near(dayChange([tcs], 1100)?.pct, 10);
  near(dayChange([tcs], 2100)?.pct, 5); // the page's total also holds 1,000 in cash, or in something that hasn't traded
  assert.equal(dayChange([], 1000), null);
  assert.deepEqual(dayChange([{ ...india, value: 0, gain: 0 }], 0), { amount: 0, pct: 0 });
});

test('each star’s move is labelled with its own day', () => {
  const apple = moved('AAPL', '2026-12-23');
  const noon = pageDay([india, apple], THU_NOON, MUMBAI);
  assert.deepEqual([dayLabel(india, noon), dayLabel(apple, noon)], ['Today', 'Wednesday']);
  const coin = moved('BTC-USD', '2026-12-26');
  const saturday = pageDay([india, coin], new Date('2026-12-26T06:00:00Z'), MUMBAI);
  assert.deepEqual([dayLabel(india, saturday), dayLabel(coin, saturday)], ['Thursday', 'Today']);
});

const SATURDAY = new Date('2026-12-26T06:00:00Z'); // after a holiday, so the last session was Thursday's
const notes = (stars: HomeStar[], now = THU_NOON) => moveNotes(stars, pageDay(stars, now, MUMBAI), 'INR');

test('what the moves don’t cover is said, and nothing is said when they cover everything', () => {
  assert.deepEqual(notes([india]), []);
  assert.deepEqual(notes([india, { ...moved('AAPL', '2026-12-23'), currency: 'USD' }]),
    ['US prices are from Wednesday, so they don’t count towards today.', 'Changes in the exchange rate aren’t part of these moves.']);
  assert.deepEqual(notes([india, moved('BTC-USD', '2026-12-26')], SATURDAY), ['Coins trade every day. Their moves are today’s, so they don’t count towards Thursday.']);
  assert.deepEqual(notes([moved('TCS.NS', '2026-12-17'), moved('AAPL', '2026-12-18')], new Date('2026-12-19T06:30:00Z')), ['Indian prices are from Thursday, so they don’t count towards Friday.']);
});

test('a holding that isn’t in the sky is named, with the day its move is missing for', () => {
  const gone = (symbol: string) => ({ ...moved(symbol, ''), move: null, gain: null, day: null });
  assert.deepEqual(notes([india, gone('THIN.NS')]), ['We don’t have today’s move for THIN.NS, so it isn’t in the sky.']);
  assert.deepEqual(notes([india, gone('A.NS'), gone('B.NS')]), ['We don’t have today’s move for A.NS and B.NS, so they aren’t in the sky.']);
  assert.deepEqual(notes([india, gone('THIN.NS')], SATURDAY), ['We don’t have Thursday’s move for THIN.NS, so it isn’t in the sky.']);
  assert.deepEqual(notes([gone('A.NS'), gone('B.NS')]), []); // the page already says there are no stars at all
});

test('an old price is said on its own, because it’s a warning', () => {
  assert.equal(oldNote([india]), null);
  assert.equal(oldNote([{ ...india, old: true }]), 'The price of TCS.NS may be out of date.');
  assert.equal(oldNote([{ ...india, old: true }, { ...moved('INFY.NS', '2026-12-24'), old: true }]), 'The prices of TCS.NS and INFY.NS may be out of date.');
  assert.equal(oldNote([{ ...india, old: true, move: null, day: null }]), null); // it isn't in the sky
});

/* The market behind the stars. */

const pulse = (market: 'in' | 'us', symbol: string, name: string, change_pct: number, as_of: string | null) => ({
  market, indices: [{ symbol: '^OTHER', name: 'Other', price: 1, change: 0, change_pct: 9, spark: [], as_of }, { symbol, name, price: 1, change: 0, change_pct, spark: [], as_of }],
}) as unknown as MarketPulse;
const nifty = pulse('in', '^NSEI', 'NIFTY 50', 0.48, '2026-12-24T06:25:00Z');
const sp500 = pulse('us', '^GSPC', 'S&P 500', -0.12, '2026-12-23T21:00:00Z');

test('a market is in the sky when you own something in it', () => {
  assert.deepEqual(marketLines([nifty, sp500], [india]), [{ id: 'in', name: 'NIFTY 50', move: 0.48 }]);
  assert.deepEqual(marketLines([nifty, sp500], [india, moved('AAPL', '2026-12-23')]).map((m) => m.name), ['NIFTY 50', 'S&P 500']);
  assert.deepEqual(marketLines([undefined, sp500], [india]), []);
});

test('an index from another day isn’t held up against your stars', () => {
  assert.deepEqual(marketLines([pulse('in', '^NSEI', 'NIFTY 50', 0.48, '2026-12-23T10:00:00Z')], [india]), []);
  assert.deepEqual(marketLines([pulse('in', '^NSEI', 'NIFTY 50', 0.48, null)], [india]), []);
});

test('someone with no holdings sees 12 large companies, with a sector each', () => {
  for (const market of ['in', 'us'] as const) {
    const quotes = Object.fromEntries(LARGE[market].map((c, i) => [c.symbol, quote(c.symbol, 100 + i, 100, market === 'in' ? IN_THU : US_THU, { regularMarketVolume: 1000 * (i + 1) })]));
    const stars = companyStars(market, quotes);
    assert.equal(stars.length, 12);
    assert.ok(stars.every((s) => s.market === market && s.move !== null && s.since === null));
    assert.ok(sectorsOf(stars).every((s) => s.label !== null), 'every company sits in a sector');
    assert.ok(sectorsOf(stars).some((s) => s.stars.length > 2), 'some of them share one');
  }
});

test('a company’s star is as large as the money traded in it', () => {
  const quotes = { 'TCS.NS': quote('TCS.NS', 100, 99, IN_THU, { regularMarketVolume: 50 }), 'INFY.NS': quote('INFY.NS', 10, 9, IN_THU, { regularMarketVolume: 900 }) };
  const [infy, tcs] = companyStars('in', quotes).filter((s) => s.symbol in quotes).sort((a, b) => b.value - a.value);
  assert.deepEqual([infy.symbol, infy.value, tcs.symbol, tcs.value], ['INFY.NS', 9000, 'TCS.NS', 5000]);
});

test('the 12 companies keep their rows while the money traded in them changes all day', () => {
  const rows = (volume: (i: number) => number) => sectorsOf(companyStars('in', Object.fromEntries(
    LARGE.in.map((c, i) => [c.symbol, quote(c.symbol, 100, 99, IN_THU, { regularMarketVolume: volume(i) })])))).map((g) => g.stars.map((s) => s.symbol));
  assert.deepEqual(rows((i) => 1000 * (i + 1)), rows((i) => 50_000 - 900 * i));
});

/* The sentence. */

const say = (kind: 'real' | 'paper' | 'companies', stars: HomeStar[], more: Partial<Parameters<typeof homeSentence>[1]> = {}, now = THU_NOON) =>
  homeSentence(kind, { stars, day: pageDay(stars, now, MUMBAI), currency: 'INR', markets: [], ...more });

test('the sentence is about your money, your paper money, or companies', () => {
  const stars = [moved('TCS.NS', '2026-12-24', 2, 102000)];
  assert.equal(say('real', stars), 'You’re up ₹2,000 today. TCS.NS rose 2.00%.');
  assert.equal(say('paper', stars), 'Your paper portfolio is up ₹2,000 today. TCS.NS rose 2.00%.');
  assert.equal(say('companies', stars), 'TCS.NS is up today.');
});

test('a loss on Friday in New York counts on Friday, and not again on Monday', () => {
  const apple = moved('AAPL', '2026-12-18', -5, 95000);
  const friday = [moved('TCS.NS', '2026-12-18', 1, 101000), apple];
  assert.match(say('real', friday, {}, new Date('2026-12-18T17:30:00Z')), /^You’re down ₹4,000 today\./); // 23:00
  assert.match(say('real', friday, {}, new Date('2026-12-19T06:30:00Z')), /^You finished Friday down ₹4,000\./);
  assert.equal(say('real', [moved('TCS.NS', '2026-12-21', 1, 102010), apple], {}, new Date('2026-12-21T06:30:00Z')), 'You’re up ₹1,010 today. TCS.NS rose 1.00%.');
});

test('a finished day and a flat one read right for paper money too', () => {
  const saturday = new Date('2026-12-26T06:00:00Z');
  assert.equal(say('paper', [moved('TCS.NS', '2026-12-24', -2, 98000)], {}, saturday), 'Your paper portfolio finished Thursday down ₹2,000. TCS.NS fell 2.00%.');
  assert.equal(say('paper', [moved('TCS.NS', '2026-12-24', 0.01, 98000)]), 'Your paper portfolio barely moved today.');
});

test('when a value is missing, no amount is given, only how the holdings compare', () => {
  const stars = [moved('TCS.NS', '2026-12-24', 2), { ...moved('AAPL', '2026-12-24', -1), value: 0, gain: null }];
  const markets = [{ id: 'in', name: 'NIFTY 50', move: 0.4 }, { id: 'us', name: 'S&P 500', move: 0.1 }];
  assert.equal(say('real', stars, { markets, noRate: true }), '1 of your 2 holdings is ahead of their own market.');
  assert.equal(say('real', stars, { noRate: true }), '1 of your 2 holdings is up today.');
  assert.equal(say('real', [...stars, moved('ITC.NS', '2026-12-24', 0)], { noRate: true }), '1 of your 3 holdings is up today.');
  assert.equal(say('real', [moved('TCS.NS', '2026-12-24', 2)], { markets: markets.slice(0, 1), noRate: true }), 'Your holding is ahead of NIFTY 50.');
  // Each one is compared with its own market's last session, so a market that isn't open yet has its say.
  assert.equal(say('real', [stars[0], moved('AAPL', '2026-12-23', 1)], { markets, noRate: true }), 'Both of your holdings are ahead of their own market.');
  const gone = { ...moved('THIN.NS', ''), move: null, gain: null, day: null };
  assert.equal(say('real', [...stars, gone], { markets, noRate: true }), '1 of the 2 holdings we can check is ahead of their own market.');
  assert.equal(say('real', [...stars, gone], { noRate: true }), '1 of the 2 holdings we can check is up today.');
  assert.equal(say('paper', stars, { markets, noRate: true }), '1 of your 2 paper positions is ahead of their own market.');
  assert.equal(say('paper', [...stars, gone], { noRate: true }), '1 of the 2 paper positions we can check is up today.');
});

test('with nothing to go on, the sentence says so', () => {
  assert.equal(say('real', []), 'We don’t know how today went yet.');
  assert.equal(say('companies', []), 'We don’t know how today went yet.');
});
