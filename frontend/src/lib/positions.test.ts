import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chatPortfolio, deskPortfolio, largestPositions, riskRequest } from './positions';
import type { PositionRow, PositionsResponse } from '@/types/api';

const row = (symbol: string, over: Partial<PositionRow> = {}): PositionRow => ({
  symbol, quantity: '10', currency: 'INR', avg_cost: '100', cost_basis: '1000', realized_pnl: '0',
  last_price: '100', fx_rate: '1', market_value: '1000', unrealized_pnl: '0', price_unavailable: false, ...over,
});
const book = (positions: PositionRow[]): PositionsResponse => ({
  account: { id: 'a', name: 'Paper', currency: 'INR', starting_cash: '100000' }, cash: '5000', realized_pnl: '0', positions,
});

test('the largest holdings come first, by value, or by cost when there is no price', () => {
  const rows = [row('A', { market_value: '50' }), row('B', { market_value: null, cost_basis: '900' }), row('C', { market_value: '400' })];
  assert.deepEqual(largestPositions(rows, 2).map((p) => p.symbol), ['B', 'C']);
  assert.deepEqual(rows.map((p) => p.symbol), ['A', 'B', 'C']);   // the caller's list keeps its order
});

test('the stock on screen is kept even when it is one of the smallest', () => {
  const rows = [row('A', { market_value: '900' }), row('B', { market_value: '400' }), row('C', { market_value: '50' })];
  assert.deepEqual(largestPositions(rows, 2, 'C').map((p) => p.symbol), ['A', 'C']);
  assert.deepEqual(largestPositions(rows, 2, 'A').map((p) => p.symbol), ['A', 'B']);
  assert.deepEqual(largestPositions(rows, 2, 'NOT-HELD').map((p) => p.symbol), ['A', 'B']);
});

test('a foreign holding goes out with its rate and its cost in its own currency', () => {
  const { body } = riskRequest(book([row('AAPL', { currency: 'USD', avg_cost: '17000', fx_rate: '85' })]));
  assert.deepEqual(body, { balance: 5000, positions: [{ symbol: 'AAPL', shares: 10, averagePrice: 200, fx_rate: 85 }] });
});

test('a foreign holding without a rate is left out and named, never counted at a rate of 1', () => {
  const { body, measured, noRate } = riskRequest(book([row('TCS.NS'), row('AAPL', { currency: 'USD', fx_rate: null })]));
  assert.deepEqual(body?.positions.map((p) => p.symbol), ['TCS.NS']);
  assert.deepEqual(measured.map((p) => p.symbol), ['TCS.NS']);
  assert.deepEqual(noRate, ['AAPL']);
});

test('a holding in the account currency needs no rate', () => {
  const { body, noRate } = riskRequest(book([row('TCS.NS', { fx_rate: null, last_price: null, market_value: null, price_unavailable: true })]));
  assert.deepEqual(body?.positions, [{ symbol: 'TCS.NS', shares: 10, averagePrice: 100, fx_rate: 1 }]);
  assert.deepEqual(noRate, []);
});

test('nothing is sent when no holding can be measured', () => {
  assert.equal(riskRequest(book([])).body, null);
  assert.equal(riskRequest(book([row('AAPL', { currency: 'USD', fx_rate: null })])).body, null);
});

test('the report covers the 12 largest holdings', () => {
  const rows = Array.from({ length: 14 }, (_, i) => row(`S${i}`, { market_value: String(i) }));
  const { measured } = riskRequest(book(rows));
  assert.equal(measured.length, 12);
  assert.equal(measured[0].symbol, 'S13');
  assert.ok(!measured.some((p) => p.symbol === 'S0' || p.symbol === 'S1'));
});

test('the desk gets every holding with its currency and rate, so sizes use the whole book', () => {
  const rows = Array.from({ length: 14 }, (_, i) => row(`S${i}`, { market_value: String(i) }));
  const sent = deskPortfolio(book([row('AAPL', { currency: 'USD', avg_cost: '17000', fx_rate: '85', market_value: '99' }), ...rows]), 'S0');
  assert.equal(sent.account_currency, 'INR');
  assert.equal(sent.balance, 5000);
  assert.equal(sent.positions.length, 15);
  assert.deepEqual(sent.positions[0], { symbol: 'AAPL', shares: 10, averagePrice: 17000, currency: 'USD', fx_rate: 85 });
});

test('the desk gets no made-up rate for a holding without one', () => {
  const [sent] = deskPortfolio(book([row('AAPL', { currency: 'USD', fx_rate: null })]), 'AAPL').positions;
  assert.equal('fx_rate' in sent, false);
});

test('Ask Polaris gets the 12 largest holdings and how many were left out', () => {
  const rows = Array.from({ length: 15 }, (_, i) => row(`S${i}`, { market_value: String(i) }));
  const sent = chatPortfolio(book(rows), 'S0');
  assert.equal(sent.positions.length, 12);
  assert.equal(sent.positions[0].symbol, 'S14');
  assert.equal(sent.positions[11].symbol, 'S0');   // the one on screen
  assert.equal(sent.holdings_left_out, 3);
  assert.deepEqual(chatPortfolio(book([row('TCS.NS')])), {
    currency: 'INR', cash_balance: 5000, positions: [{ symbol: 'TCS.NS', quantity: 10, average_cost: 100 }],
  });
});

test('the risk report is asked for again when holdings change, not when prices or rates move', () => {
  const before = book([row('AAPL', { quantity: '3', market_value: '700', fx_rate: '84.1' }), row('TCS.NS', { quantity: '5', market_value: '500' })]);
  const moved = book([row('AAPL', { quantity: '3', market_value: '400', fx_rate: '85.2' }), row('TCS.NS', { quantity: '5', market_value: '900' })]);
  const bought = book([row('AAPL', { quantity: '4', market_value: '700', fx_rate: '84.1' }), row('TCS.NS', { quantity: '5', market_value: '500' })]);
  assert.equal(riskRequest(moved).key, riskRequest(before).key);
  assert.notEqual(riskRequest(bought).key, riskRequest(before).key);
});
