import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { PositionsResponse } from '@/types/api';
import { orderRisk, orderValue, riskWords, sizeByRisk, sizeForBook, sizeWords, suggestedSize } from './sizing';

test('risks the stated share of equity between entry and stop', () => {
  // 1% of 10,00,000 = 10,000 at risk; 40.60 per share to the stop -> 246 shares.
  const r = sizeByRisk({ equityBase: 1_000_000, cashBase: 1_000_000, riskPct: 1, entry: 2902, stop: 2861.4, fx: 1 });
  assert.ok(r);
  assert.equal(r.quantity, 246);
  assert.ok(r.riskBase <= 10_000);
  assert.equal(r.cappedByCash, false);
});

test('converts instrument currency into the base currency', () => {
  // $5 per share to the stop at 85 INR/USD = 425 INR per share; 10,000 / 425 -> 23.
  const r = sizeByRisk({ equityBase: 1_000_000, cashBase: 1_000_000, riskPct: 1, entry: 200, stop: 195, fx: 85 });
  assert.equal(r?.quantity, 23);
});

test('cash caps the size when the stop is tight', () => {
  const r = sizeByRisk({ equityBase: 100_000, cashBase: 5_000, riskPct: 2, entry: 100, stop: 99.9, fx: 1 });
  assert.equal(r?.quantity, 50);
  assert.equal(r?.cappedByCash, true);
});

test('crypto sizes in fractions', () => {
  const r = sizeByRisk({ equityBase: 100_000, cashBase: 100_000, riskPct: 1, entry: 60_000, stop: 58_000, fx: 1, fractional: true });
  assert.equal(r?.quantity, 0.5);
});

test('refuses a stop at or above entry', () => {
  assert.equal(sizeByRisk({ equityBase: 1e5, cashBase: 1e5, riskPct: 1, entry: 100, stop: 100, fx: 1 }), null);
  assert.equal(sizeByRisk({ equityBase: 1e5, cashBase: 1e5, riskPct: 1, entry: 100, stop: 120, fx: 1 }), null);
});

const holding = (market_value: string | null, cost_basis: string) => ({ market_value, cost_basis }) as PositionsResponse['positions'][number];
const book = (cash: string, positions = [holding('300000', '250000')]) => ({ cash, positions });

test('the ticket sizes from the price it will fill at, so the risk stays inside the limit', () => {
  // 1% of 10,00,000 is 10,000. The plan's entry is 1,400 with a stop at 1,360.
  const order = { book: book('700000'), riskPct: 1, stop: 1360, fx: 1, fractional: false };
  assert.equal(sizeForBook({ ...order, entry: 1400 })?.quantity, 250);
  for (const [price, quantity] of [[1410, 200], [1390, 333]]) {
    const r = sizeForBook({ ...order, entry: price });
    assert.equal(r?.quantity, quantity);
    assert.ok(r.riskBase <= 10_000);
  }
});

test('a dollar stock in a rupee account is sized in rupees', () => {
  // $5 to the stop at 85 is 425 rupees a share.
  assert.equal(sizeForBook({ book: book('700000'), riskPct: 1, entry: 200, stop: 195, fx: 85, fractional: false })?.quantity, 23);
});

test('a coin can be sized in fractions', () => {
  assert.equal(sizeForBook({ book: book('700000'), riskPct: 1, entry: 60_000, stop: 40_000, fx: 1, fractional: true })?.quantity, 0.5);
});

test('there is no size without a stop below the price, a price, a rate, a risk setting or a book', () => {
  const order = { book: book('700000'), riskPct: 1, entry: 1400, stop: 1360, fx: 1, fractional: false };
  for (const missing of [{ stop: 1450 }, { stop: 1400 }, { stop: null }, { stop: NaN }, { stop: 0 }, { entry: null }, { fx: null }, { riskPct: null }, { book: null }]) {
    assert.equal(sizeForBook({ ...order, ...missing }), null, JSON.stringify(missing));
  }
});

test('a holding with no price counts at what it cost', () => {
  const r = sizeForBook({ book: book('700000', [holding(null, '300000')]), riskPct: 1, entry: 1400, stop: 1360, fx: 1, fractional: false });
  assert.equal(r?.quantity, 250);
});

test('the suggestion says when cash is what limits it, and is silent when nothing fits', () => {
  const size = { quantity: 239, riskBase: 9990, costBase: 1, cappedByCash: false };
  assert.equal(suggestedSize(size), 'Suggested 239, sized to your risk per trade.');
  assert.equal(suggestedSize({ ...size, quantity: 50, cappedByCash: true }), 'Suggested 50. Cash limits this size below your risk budget.');
  assert.equal(suggestedSize({ ...size, quantity: 0 }), undefined);
  assert.equal(suggestedSize(null), undefined);
});

const sized = (quantity: number) => ({ quantity, riskBase: quantity * 43, costBase: quantity * 1405, cappedByCash: false });

test('the plan names what its size counts, and says why there is none', () => {
  assert.equal(sizeWords(sized(268), 'Equity'), '268 shares');
  assert.equal(sizeWords(sized(1), 'Equity'), '1 share');
  assert.equal(sizeWords(sized(0.5), 'Crypto'), '0.5000 units');
  assert.equal(sizeWords(sized(3), 'Future'), '3 units');
  assert.equal(sizeWords(null, 'Equity'), 'Unavailable');
  assert.equal(sizeWords(sized(0), 'Equity'), 'Less than one share');
  assert.equal(sizeWords(sized(0), 'Future'), 'Less than one unit');
  assert.equal(sizeWords(sized(0), 'Crypto'), 'Less than 0.0001 units'); // coins are sized to four decimals
});

test('money at risk is a loss, nothing, or unknown, and never a minus in front of a word', () => {
  assert.equal(riskWords(sized(268), 'INR'), '−₹11,524.00');
  assert.equal(riskWords(sized(0), 'INR'), 'Nothing');
  assert.equal(riskWords(null, 'INR'), 'Unavailable');
});

test('the ticket has no order value until there is a quantity', () => {
  assert.equal(orderValue(5, 7102.5, 'INR'), '₹7,102.50');
  assert.equal(orderValue(0, 0, 'INR'), '');
  assert.equal(orderValue(NaN, NaN, 'INR'), '');
  assert.equal(orderValue(5, null, 'INR'), 'Unavailable'); // no price or no rate
});

test('the ticket says when no stop is set, and waits for a quantity and a stop that can work', () => {
  const order = { quantity: 5, stop: '1362', stopError: false, risk: 292.5, currency: 'INR' };
  assert.equal(orderRisk(order), '−₹292.50');
  assert.equal(orderRisk({ ...order, stop: '', risk: null }), 'No stop set');
  assert.equal(orderRisk({ ...order, stop: '', quantity: 0, risk: null }), 'No stop set');
  assert.equal(orderRisk({ ...order, quantity: 0, risk: 0 }), '');
  assert.equal(orderRisk({ ...order, stopError: true, risk: null }), ''); // the field says what is wrong
  assert.equal(orderRisk({ ...order, risk: null }), 'Unavailable'); // no rate
});
