import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ApiError } from './api';
import { rateText, readStatus, realTotals, sortHoldings, type RealRead } from './real';
import type { Account, HoldingRow, HoldingsResponse } from '../types/api';

const account = (name: string): Account => ({
  id: name, name, kind: 'real', currency: 'INR', starting_cash: null, created_at: '2026-12-01T00:00:00Z', broker: 'zerodha',
  sync: { connection_id: name, status: 'connected', last_synced_at: null },
});

/** A holding worth `value` that cost `invested`, both in its own currency. */
const holding = (symbol: string, value: number | null, invested: number | null, fx: number | null = 1): HoldingRow => ({
  symbol, broker_symbol: symbol, exchange: 'NSE', isin: null, quantity: '1', currency: fx === 1 ? 'INR' : 'USD',
  avg_price: invested === null ? null : String(invested), last_price: value === null ? null : String(value),
  market_value: value === null ? null : String(value), invested: invested === null ? null : String(invested),
  unrealized_pnl: value === null || invested === null ? null : String(value - invested), unrealized_pnl_pct: null,
  day_change_pct: null, fx_rate: fx === null ? null : String(fx),
  market_value_base: value === null || fx === null ? null : String(value * fx), price_unavailable: value === null, margin_funded_quantity: null,
});

const read = (name: string, holdings: HoldingRow[], more: Partial<HoldingsResponse> = {}): RealRead => ({
  account: account(name), error: null,
  data: {
    account: { id: name, name, kind: 'real', currency: 'INR' }, as_of: '2026-12-24T06:00:00Z', base_currency: 'INR', holdings, not_shown: [],
    totals: {
      market_value: null, invested: null, unrealized_pnl: null, unrealized_pnl_pct: null, market_value_base: null,
      left_out: holdings.filter((h) => h.market_value === null).map((h) => h.broker_symbol),
    },
    ...more,
  },
});
const ended = (name: string): RealRead => ({ account: account(name), error: new ApiError('Your session has ended.', 409, 'needs_reconnect') });

test('accounts add up in the base currency', () => {
  const t = realTotals([read('Zerodha', [holding('TCS', 4000, 3000)]), read('INDmoney', [holding('AAPL', 200, 100, 80)])]);
  assert.equal(t.base, 'INR');
  assert.equal(t.value, 4000 + 16000);
  assert.equal(t.pnl, 1000 + 8000);
  assert.equal(t.invested, 3000 + 8000);
  assert.deepEqual([t.missing, t.leftOut, t.notShown], [[], [], []]);
});

test('an account that could not be read is named, and the total covers the others', () => {
  const t = realTotals([read('Zerodha', [holding('TCS', 4000, 3000)]), ended('Groww')]);
  assert.equal(t.value, 4000);
  assert.deepEqual(t.missing, ['Groww']);
});

test('with no account to read there is no total, never zero', () => {
  const t = realTotals([ended('Groww')]);
  assert.deepEqual([t.value, t.pnl, t.invested, t.asOf], [null, null, null, null]);
});

test('zero is only for a connected account that holds nothing', () => {
  assert.equal(realTotals([read('Zerodha', [])]).value, 0);
});

test('a holding without a price is named and left out of the total', () => {
  const t = realTotals([read('Zerodha', [holding('TCS', 4000, 3000), holding('NEWCO', null, 500)])]);
  assert.equal(t.value, 4000);
  assert.deepEqual(t.leftOut, ['NEWCO']);
  assert.equal(realTotals([read('Zerodha', [holding('NEWCO', null, 500)])]).value, null);
});

test('without an exchange rate there is no total in the base currency', () => {
  const t = realTotals([read('INDmoney', [holding('TCS', 4000, 3000), holding('AAPL', 200, 100, null)])]);
  assert.deepEqual([t.value, t.pnl, t.invested], [null, null, null]);
  assert.equal(t.noRate, true);
});

test('gains count only holdings whose cost is known', () => {
  const crypto = holding('BTC', 9000, null);
  const mixed = realTotals([read('Binance', [crypto, holding('TCS', 4000, 3000)])]);
  assert.deepEqual([mixed.value, mixed.pnl, mixed.invested], [13000, 1000, 3000]);
  assert.equal(realTotals([read('Binance', [crypto])]).pnl, null);
});

test('rows the broker sent that could not be read are named, and the oldest read is the time shown', () => {
  const t = realTotals([
    read('Zerodha', [], { not_shown: ['SGB'], as_of: '2026-12-24T06:05:00Z' }),
    read('Groww', [], { not_shown: ['XYZ'], as_of: '2026-12-24T06:01:00Z' }),
  ]);
  assert.deepEqual(t.notShown, ['SGB', 'XYZ']);
  assert.equal(t.asOf, '2026-12-24T06:01:00Z');
});

test('an account shows what its last read found', () => {
  assert.equal(readStatus(read('Zerodha', [])), 'connected');
  assert.equal(readStatus(ended('Zerodha')), 'needs_reconnect');
  assert.equal(readStatus({ ...read('Zerodha', []), error: new ApiError('Down.', 503) }), 'connected');
  assert.equal(readStatus({ account: account('Zerodha'), error: new ApiError('Down.', 503) }), 'error');
  const known = account('Zerodha');
  known.sync!.status = 'needs_reconnect';
  assert.equal(readStatus({ account: known, error: null }), 'needs_reconnect');
});

const usd = (rate: string | null, as_of: string | null) => ({ fx: { USD: { rate, as_of, source: 'Yahoo Finance (delayed)' } } });

test('a mixed total names each rate it used once, at its oldest', () => {
  const t = realTotals([
    read('INDmoney', [holding('AAPL', 200, 100, 84.92)], usd('84.92', '2026-12-24T06:05:00Z')),
    read('Binance', [holding('BTC', 9000, null, 84.9)], usd('84.9', '2026-12-24T06:01:00Z')),
  ]);
  assert.deepEqual(t.rates, [{ currency: 'USD', rate: 84.9, asOf: '2026-12-24T06:01:00Z' }]);
});

test('no rate is named when none was used, or when the API does not send them yet', () => {
  assert.deepEqual(realTotals([read('Zerodha', [holding('TCS', 4000, 3000)], { fx: {} })]).rates, []);
  assert.deepEqual(realTotals([read('INDmoney', [holding('AAPL', 200, 100, 84.92)])]).rates, []);
  assert.deepEqual(realTotals([read('INDmoney', [holding('AAPL', 200, 100, null)], usd(null, null))]).rates, []);
  assert.deepEqual(realTotals([read('INDmoney', [holding('AAPL', null, 100, 84.92)], usd('84.92', null))]).rates, []); // no price, so no part in the total
});

test('a rate reads the way people quote it, with its age', () => {
  const asOf = new Date(Date.now() - 5 * 60_000).toISOString();
  assert.equal(rateText({ currency: 'USD', rate: 84.92, asOf }, 'INR'), '1 USD = ₹84.92, 5m ago');
  assert.equal(rateText({ currency: 'INR', rate: 0.0117758, asOf }, 'USD'), '1 USD = ₹84.92, 5m ago'); // not 1 INR = $0.01178
  assert.equal(rateText({ currency: 'USD', rate: 84.92, asOf: null }, 'INR'), '1 USD = ₹84.92, time not known');
});

test('holdings come by value, and sort by what they are worth in one currency', () => {
  const rows = [holding('TCS', 4000, 3000), holding('AAPL', 200, 100, 80), holding('NEWCO', null, 500), holding('BTC', 100, null, 80)]
    .map((r, i) => ({ ...r, accountName: ['Zerodha', 'INDmoney', 'Zerodha', 'Binance'][i], day_change_pct: ['1.5', '-2', null, '10'][i] }));
  const order = (spec: Parameters<typeof sortHoldings>[1]) => sortHoldings(rows, spec).map((r) => r.symbol);
  assert.deepEqual(order(null), ['AAPL', 'BTC', 'TCS', 'NEWCO']);
  assert.deepEqual(order({ key: 'value', dir: 'asc' }), ['TCS', 'BTC', 'AAPL', 'NEWCO']);
  assert.deepEqual(order({ key: 'unrealised', dir: 'desc' }), ['AAPL', 'TCS', 'BTC', 'NEWCO']); // $100 at 80 is more than ₹1,000
  assert.deepEqual(order({ key: 'day', dir: 'desc' }), ['BTC', 'TCS', 'AAPL', 'NEWCO']);
  assert.deepEqual(order({ key: 'symbol', dir: 'asc' }), ['AAPL', 'BTC', 'NEWCO', 'TCS']);
  assert.deepEqual(order({ key: 'account', dir: 'asc' }), ['BTC', 'AAPL', 'TCS', 'NEWCO']);
});
