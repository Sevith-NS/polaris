import assert from 'node:assert/strict';
import { test } from 'node:test';
import { alertPrice, describeAlert } from './alerts';
import type { Alert } from '../types/api';

const alert = (more: Partial<Alert> = {}): Alert => ({
  id: 'a1', symbol: 'INFY.NS', kind: 'price_below', threshold: '1550.5', status: 'active', note: 'Old support',
  reference_price: '1612.3', created_at: '2026-12-20T00:00:00Z', triggered_at: null, last_checked_at: null, ...more,
});

test('a level shows its currency when that is known, and never a guess', () => {
  assert.equal(describeAlert(alert(), 'INR'), 'INFY.NS price falls to ₹1,550.50');
  assert.equal(describeAlert(alert({ symbol: 'AAPL', kind: 'price_above', threshold: '240' }), 'USD'), 'AAPL price rises to $240.00');
  assert.equal(describeAlert(alert(), null), 'INFY.NS price falls to 1,550.5');
  assert.equal(describeAlert(alert()), 'INFY.NS price falls to 1,550.5');
  assert.equal(describeAlert(alert({ kind: 'move_pct', threshold: '3' }), 'INR'), 'INFY.NS moves 3% or more in a day');
});

test('a level is shown with every decimal it has', () => {
  const at = (threshold: string, currency: string) => describeAlert(alert({ threshold }), currency).replace('INFY.NS price falls to ', '');
  assert.equal(at('0.00001942', 'USD'), '$0.00001942');
  assert.equal(at('1420.555', 'INR'), '₹1,420.555');
  assert.equal(at('1200', 'GBp'), '£12.00'); // set in pence, as the quote is
  assert.equal(at('1200.5', 'GBp'), '£12.005');
});

test('a price seen by an alert is rounded like any price', () => {
  assert.equal(alertPrice('1420.55004883', 'INR'), '₹1,420.55');
  assert.equal(alertPrice('0.00001942', 'USD'), '$0.00001942');
  assert.equal(alertPrice('1200', 'GBp'), '£12.00');
  assert.equal(alertPrice('1420.5', null), '1,420.50');
});
