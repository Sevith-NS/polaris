import { test } from 'node:test';
import assert from 'node:assert/strict';
import { allClosed, EXCHANGES, exchangesOf, sessionWords, stockSession } from './sessions';

const NOON_IN_MUMBAI = new Date('2026-12-24T06:30:00Z'); // a Thursday, 01:30 in New York
const SATURDAY = new Date('2026-12-26T06:30:00Z');

test('exchanges are all closed only when every one of them is', () => {
  assert.equal(allClosed(['nse'], NOON_IN_MUMBAI), false);
  assert.equal(allClosed(['nyse'], NOON_IN_MUMBAI), true);
  assert.equal(allClosed(['nse', 'nyse'], NOON_IN_MUMBAI), false);
  assert.equal(allClosed(['nse', 'nyse'], SATURDAY), true);
});

test('with no exchange whose hours are known, nothing counts as closed', () => {
  assert.equal(allClosed([], SATURDAY), false);
  assert.equal(allClosed(['nse', 'unheard-of'], SATURDAY), false);
});

test('symbols name the exchanges they trade on, once each', () => {
  assert.deepEqual(exchangesOf(['TCS.NS', 'INFY.NS', 'AAPL']), ['nse', 'nyse']);
});

test('one symbol that trades all the time, or at hours we do not know, leaves the list empty', () => {
  assert.deepEqual(exchangesOf(['TCS.NS', 'BTC-USD']), []);
  assert.deepEqual(exchangesOf(['TCS.NS', 'GC=F']), []);
  assert.deepEqual(exchangesOf([]), []);
});

test('an exchange is only called open once it has traded today, so a holiday never reads as an open market', () => {
  const [nse, nyse] = EXCHANGES;
  const noon = new Date('2026-12-24T06:30:00Z');
  assert.equal(sessionWords(nse, '2026-12-24T06:25:00Z', noon), 'NSE is open');
  assert.equal(sessionWords(nyse, '2026-12-23T21:00:00Z', noon), 'NYSE is closed');
  assert.equal(sessionWords(nse, '2026-12-24T10:00:00Z', new Date('2026-12-25T06:30:00Z')), 'NSE has no trades yet today'); // Christmas
  assert.equal(sessionWords(nyse, '2026-12-24T18:00:00Z', new Date('2026-12-24T18:31:00Z')), 'NYSE hasn’t traded for a while'); // it closed at 13:00
  assert.equal(sessionWords(nyse, '2026-12-24T18:00:00Z', new Date('2026-12-24T18:29:00Z')), 'NYSE is open');
  assert.equal(sessionWords(nse, null, noon), null); // nobody knows
  assert.equal(sessionWords(nyse, undefined, noon), 'NYSE is closed'); // its hours say so on their own
});

test('a stock’s exchange is only called open once the stock has a price from today', () => {
  const at = (iso: string) => Date.parse(iso) / 1000;
  const noon = new Date('2026-12-24T06:30:00Z'); // Thursday 12:00 in Mumbai
  assert.deepEqual(stockSession('INFY.NS', at('2026-12-24T04:10:00Z'), noon), { open: true, text: 'NSE open' }); // quiet for hours, and still open
  assert.deepEqual(stockSession('INFY.NS', at('2026-12-24T10:00:00Z'), new Date('2026-12-25T06:30:00Z')), { open: false, text: 'No price yet today' }); // Christmas
  assert.deepEqual(stockSession('INFY.NS', at('2026-12-24T10:00:00Z'), new Date('2026-12-24T14:00:00Z')), { open: false, text: 'NSE closed' });
  assert.deepEqual(stockSession('INFY.NS', undefined, noon), { open: true, text: 'NSE open' }); // the hours are all there is
  assert.deepEqual(stockSession('BTC-USD', undefined, noon), { open: true, text: 'Trading 24/7' });
  assert.equal(stockSession('GC=F', undefined, noon), null);
});
