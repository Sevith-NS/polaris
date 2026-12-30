import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hasGaps, keepPrices, quotesPath } from './useQuotes';

test('coins priced by Binance only are not asked of Yahoo', () => {
  assert.equal(quotesPath(['HAL.NS', 'BTCUSDT.BINANCE', '^NSEI']), '/api/quotes?symbols=HAL.NS%2C%5ENSEI');
  assert.equal(quotesPath(['BTCUSDT.BINANCE']), null);
  assert.equal(quotesPath([]), null);
});

test('a list past the limit asks for the first 250 that have a price', () => {
  const symbols = ['ABC.BINANCE', ...Array.from({ length: 260 }, (_, i) => `S${i}`)];
  const asked = decodeURIComponent(quotesPath(symbols)!).split('=')[1].split(',');
  assert.equal(asked.length, 250);
  assert.equal(asked[0], 'S0');
});

test('an answer has gaps when a price is still to come, not when Yahoo has no such symbol or its price is old', () => {
  const quotes = { 'TCS.NS': { symbol: 'TCS.NS', regularMarketPrice: 3210 }, OLD: { symbol: 'OLD', regularMarketPrice: 5, stale: true }, NOPE: { symbol: 'NOPE', unknown: true, error: 'Yahoo Finance doesn’t have NOPE.' } };
  assert.equal(hasGaps({ quotes, closes: {} }), false);
  assert.equal(hasGaps({ quotes: { ...quotes, 'ITC.NS': { symbol: 'ITC.NS', error: 'Market data temporarily unavailable.' } }, closes: {} }), true);
  assert.equal(hasGaps(undefined), false);
});

test('a price that couldn’t be read again stays, marked as old', () => {
  const busy = { symbol: 'TCS.NS', error: 'Market data temporarily unavailable.' };
  const before = { 'TCS.NS': { symbol: 'TCS.NS', regularMarketPrice: 3210 }, 'ITC.NS': { symbol: 'ITC.NS', regularMarketPrice: 408 } };
  const now = { 'TCS.NS': busy, 'ITC.NS': { symbol: 'ITC.NS', regularMarketPrice: 409 }, 'LT.NS': { ...busy, symbol: 'LT.NS' } };
  assert.deepEqual(keepPrices(before, now), { 'TCS.NS': { symbol: 'TCS.NS', regularMarketPrice: 3210, stale: true }, 'ITC.NS': now['ITC.NS'], 'LT.NS': now['LT.NS'] });
  const gone = { symbol: 'TCS.NS', unknown: true, error: 'Yahoo Finance doesn’t have TCS.NS.' };
  assert.deepEqual(keepPrices(before, { 'TCS.NS': gone }), { ...before, 'TCS.NS': gone });
});
