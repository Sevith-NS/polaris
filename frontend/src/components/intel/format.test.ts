import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fmtBig } from './format';

test('statement amounts carry the currency they were reported in', () => {
  assert.equal(fmtBig(19_277_000_000, 'USD'), '$19.28B');
  assert.equal(fmtBig(2_553_240_000_000, 'INR'), '₹2.55 L Cr');
  assert.equal(fmtBig(4_500_000_000, 'INR'), '₹450 Cr');
  assert.equal(fmtBig(28_300_000_000, 'EUR'), '€28.30B');
  assert.equal(fmtBig(4_500_000, 'GBP'), '£4.5M');
});

test('an amount with no known currency shows no symbol, never a dollar sign', () => {
  assert.equal(fmtBig(28_300_000_000, null), '28.30B');
});

test('a loss has its minus sign in front of the currency', () => {
  assert.equal(fmtBig(-5_000_000_000, 'USD'), '−$5.00B');
  assert.equal(fmtBig(-4_500_000_000, 'INR'), '−₹450 Cr');
  assert.equal(fmtBig(null, 'USD'), 'Unavailable');
});
