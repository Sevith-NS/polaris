import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CURRENCIES, currencyOptions, guessCurrency } from './currency';

test('an Indian time zone means rupees, whatever English the browser is set to', () => {
  assert.equal(guessCurrency('Asia/Kolkata', 'en-US'), 'INR');
  assert.equal(guessCurrency('Asia/Calcutta', 'en-US'), 'INR'); // the name Edge and Node still report
  assert.equal(guessCurrency('Asia/Calcutta', 'en-GB'), 'INR');
});

test('anywhere else the browser language decides', () => {
  assert.equal(guessCurrency('Europe/London', 'en-GB'), 'GBP');
  assert.equal(guessCurrency('America/New_York', 'en-US'), 'USD');
  assert.equal(guessCurrency('America/New_York', 'hi'), 'INR');
  assert.equal(guessCurrency('Europe/Berlin', 'de'), 'EUR');
});

test('an unknown zone or language falls back, never throws', () => {
  assert.equal(guessCurrency('Etc/Unknown', 'en-GB'), 'GBP');
  assert.equal(guessCurrency(undefined, 'en-AU'), 'AUD');
  assert.equal(guessCurrency('Etc/Unknown', 'pt-BR'), 'USD');
  assert.equal(guessCurrency('Etc/Unknown', 'not a language'), 'USD');
  assert.equal(guessCurrency(undefined, ''), 'USD');
});

test('settings offers the currencies setup does, and one saved outside them too', () => {
  assert.deepEqual(currencyOptions('INR').map((o) => o.value), CURRENCIES.map((c) => c.code));
  assert.deepEqual(currencyOptions('INR')[0], { value: 'INR', label: 'Indian rupee (INR)' });
  assert.deepEqual(currencyOptions('NZD').at(-1), { value: 'NZD', label: 'NZD' });
});
