import assert from 'node:assert/strict';
import { test } from 'node:test';
import { normalizeQuote } from './instrument';

const q = (currency: string | null | undefined, regularMarketPrice?: number) => ({ symbol: 'X', currency, regularMarketPrice });

test('a price quoted in pence or cents is shown in the main unit', () => {
  assert.deepEqual(normalizeQuote(q('GBp', 250)), { price: 2.5, currency: 'GBP' });
  assert.deepEqual(normalizeQuote(q('INR', 250)), { price: 250, currency: 'INR' });
});

test('a quote that names no currency stays without one, never dollars', () => {
  assert.deepEqual(normalizeQuote(q(null, 26_142.1)), { price: 26_142.1, currency: null });
  assert.deepEqual(normalizeQuote(undefined), { price: null, currency: null });
  assert.deepEqual(normalizeQuote(q('INR')), { price: null, currency: 'INR' });
});
