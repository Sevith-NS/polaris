import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fillMessage, orderIds } from './orders';
import { formatDateTime } from './format';

test('pressing the button again sends the same id, so a lost reply cannot buy twice', () => {
  const idFor = orderIds();
  const first = idFor('AAPL', 'buy', '5', '180');
  assert.match(first, /^[0-9a-f-]{36}$/);
  assert.equal(idFor('AAPL', 'buy', '5', '180'), first);
});

test('a changed order is a new order, and going back to the first one is not', () => {
  const idFor = orderIds();
  const first = idFor('AAPL', 'buy', '5', '180');
  const ids = [first, idFor('AAPL', 'buy', '6', '180'), idFor('AAPL', 'sell', '5', '180'), idFor('AAPL', 'buy', '5', '')];
  assert.equal(new Set(ids).size, 4);
  assert.equal(idFor('AAPL', 'buy', '5', '180'), first);
});

test('a new ticket starts with new ids', () => {
  assert.notEqual(orderIds()('AAPL', 'buy', '5'), orderIds()('AAPL', 'buy', '5'));
});

const fill = { fill_id: 'f1', duplicate: false, symbol: 'TCS.NS', side: 'buy' as const, quantity: '5', price: '4120', currency: 'INR' };

test('a fill says what was bought and at what price', () => {
  assert.equal(fillMessage({ ...fill, market_closed: false, price_as_of: '2026-12-24T06:00:00Z' }), 'You bought 5 TCS.NS on paper at ₹4,120.00.');
  assert.equal(fillMessage({ ...fill, side: 'sell', market_closed: null }), 'You sold 5 TCS.NS on paper at ₹4,120.00.');
});

test('a fill while the market is shut says which price it used', () => {
  const at = '2026-12-23T10:00:00Z';
  assert.equal(fillMessage({ ...fill, market_closed: true, price_as_of: at }),
    `You bought 5 TCS.NS on paper at ₹4,120.00. The market is closed, so that’s the last price before the close, from ${formatDateTime(at)}.`);
  assert.equal(fillMessage({ ...fill, market_closed: true, price_as_of: null }),
    'You bought 5 TCS.NS on paper at ₹4,120.00. The market is closed, so that’s the last price before the close.');
});

test('a repeat of an order the server already filled is not a second fill', () => {
  assert.equal(fillMessage({ fill_id: 'f1', duplicate: true }), 'That order was already placed.');
});
