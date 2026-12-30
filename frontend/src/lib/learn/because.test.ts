import assert from 'node:assert/strict';
import { test } from 'node:test';
import { becauseOf, filingDay } from './because';

const day = (now: string) => filingDay(new Date(now)).toISOString().slice(0, 10);

test('funds must show their US shares 45 days after a quarter ends', () => {
  assert.equal(day('2026-08-20T12:00:00Z'), '2026-08-14'); // 30 June and 45 days
  assert.equal(day('2026-08-14T12:00:00Z'), '2026-08-14'); // the day itself counts
  assert.equal(day('2026-08-13T12:00:00Z'), '2026-05-15'); // the day before, it's still the last one
});

test('a weekend or a holiday moves the day on', () => {
  assert.equal(day('2026-12-24T12:00:00Z'), '2026-11-16'); // 14 November 2026 is a Saturday
  assert.equal(day('2027-02-20T12:00:00Z'), '2027-02-16'); // a Sunday, then Presidents’ Day
  assert.equal(day('2027-02-15T12:00:00Z'), '2026-11-16'); // so on the holiday the old one is still the last
  assert.equal(day('2027-01-02T12:00:00Z'), '2026-11-16'); // across New Year
});

const now = new Date('2026-12-24T12:00:00Z');
const rows = (...held: [string, string][]) => becauseOf(held.map(([symbol, name]) => ({ symbol, name })), now);

test('a US share leads to the lesson on filings, an Indian one to foreign money', () => {
  assert.deepEqual(rows(['NVDA', 'Nvidia'], ['HDFCBANK.NS', 'HDFC Bank']).map((r) => [r.name, r.lesson]), [['Nvidia', 'fund-filings'], ['HDFC Bank', 'india-flows']]);
  assert.match(rows(['NVDA', 'Nvidia'])[0].said, /by 16 November\.$/);
  assert.equal(rows(['TCS.BO', 'TCS'])[0].lesson, 'india-flows');
});

test('each lesson comes up once, for the largest holding it fits', () => {
  assert.deepEqual(rows(['AAPL', 'Apple'], ['NVDA', 'Nvidia'], ['MSFT', 'Microsoft']).map((r) => r.name), ['Apple']);
});

test('nothing is said about what neither lesson covers', () => {
  assert.deepEqual(rows(['BTC-USD', 'Bitcoin'], ['VOD.L', 'Vodafone'], ['^NSEI', 'NIFTY 50'], ['USDINR=X', 'Dollar']), []);
});
