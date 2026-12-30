import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  direction, formatDateTime, formatDay, formatDuration, formatList, formatLongDay, formatMoney, formatMonth, formatPct, formatQuantity, formatShare, formatSigned, formatSignedMoney,
  formatCompact, formatCrore, formatDollars, formatNumber, priceDigits, UNAVAILABLE, recencyGroup,
} from './format';
import { EXCHANGES, sessionState } from './sessions';

test('changes that round to zero are flat, with no sign', () => {
  assert.equal(direction(-0.0001), 'flat');
  assert.equal(formatPct(-0.0001), '0.00%');
  assert.equal(formatSignedMoney(-0.004, 'USD'), '$0.00');
  assert.equal(direction(-0.006), 'down');
  assert.equal(formatPct(0.006), '+0.01%');
});

test('a score has a sign, and one that rounds to zero has none', () => {
  assert.deepEqual([0.424, -0.31, 0, -0.001, null].map((v) => formatSigned(v)), ['+0.42', '−0.31', '0.00', '0.00', 'Unavailable']);
  assert.equal(formatSigned(-1.25, 1), '−1.3');
});

test('a share or a size in percent has no plus', () => {
  assert.deepEqual([39, 0.04, -2.71, undefined, Number.NaN].map((v) => formatShare(v)), ['39.0%', '0.0%', '−2.7%', 'Unavailable', 'Unavailable']);
  assert.equal(formatShare(1234.567, 2), '1,234.57%');
});

test('a price below 1 keeps four meaningful digits', () => {
  assert.equal(formatMoney(0.00000194), '$0.00000194');
  assert.equal(formatMoney('0.043217', 'INR'), '₹0.04322');
  assert.equal(formatMoney(-0.1234), '−$0.1234');
  // Cents never drop, and from 1 up nothing changes.
  assert.equal(formatMoney(0.5), '$0.50');
  assert.equal(formatMoney(0), '$0.00');
  assert.equal(formatMoney(1234.5678), '$1,234.57');
  assert.equal(formatMoney(0.4321, 'USD', 0), '$0');   // a caller's own precision wins
  // 8 is the most the API accepts for a stop.
  assert.deepEqual([240.1, 1, 0.5, 0.00000194, 0.0000000012, 0].map(priceDigits), [2, 2, 4, 8, 8, 2]);
});

test('money in an unknown currency is a plain number, never dollars', () => {
  assert.equal(formatMoney(1234.5, null), '1,234.50');
  assert.equal(formatMoney(-3, null), '−3.00');
  assert.equal(formatSignedMoney(3, null), '+3.00');
  assert.equal(formatMoney(null, null), 'Unavailable');
});

test('a price change is shown in the same decimals as its price', () => {
  assert.equal(formatSignedMoney(0.00000002, 'USD', priceDigits(0.00000194)), '+$0.00000002');
  assert.equal(formatSignedMoney(-1.254, 'USD', priceDigits(240.1)), '−$1.25');
  assert.equal(formatSignedMoney(-0.1, 'USD', priceDigits(0.5)), '−$0.1000');
});

test('a quantity shows every decimal it has', () => {
  assert.equal(formatQuantity('0.12345678'), '0.12345678');
  assert.equal(formatQuantity('5'), '5');
  assert.equal(formatQuantity('120000.50'), '120,000.5');
  assert.equal(formatQuantity(null), 'Unavailable');
});

test('a list of names reads as a sentence', () => {
  assert.equal(formatList(['TCS.NS']), 'TCS.NS');
  assert.equal(formatList(['TCS.NS', 'AAPL']), 'TCS.NS and AAPL');
  assert.equal(formatList(['TCS.NS', 'AAPL', 'INFY.NS']), 'TCS.NS, AAPL, and INFY.NS');
  // A long one is cut, so a note never runs to a paragraph.
  assert.equal(formatList(['A', 'B', 'C', 'D', 'E', 'F', 'G'], 4), 'A, B, C, D, and 3 more');
  assert.equal(formatList(['A', 'B', 'C', 'D', 'E'], 4), 'A, B, C, D, and E');   // one more is shown by name
});

test('durations read in seconds, then minutes and seconds', () => {
  assert.equal(formatDuration(8_900), '8s');
  assert.equal(formatDuration(65_000), '1m 05s');
  assert.equal(formatDuration(-20), '0s');
});

test('a chat time reads day, month and clock, with the year only when it differs', () => {
  const now = new Date('2026-11-03T10:00:00Z');
  assert.equal(formatDateTime('2026-11-03T08:35:00Z', now, 'UTC'), '3 Nov, 08:35');
  assert.equal(formatDateTime('2025-12-31T23:05:00Z', now, 'UTC'), '31 Dec 2025, 23:05');
  assert.equal(formatDateTime('not a date', now), '');
});

test('chats group by calendar day, not by 24-hour windows', () => {
  const now = new Date(2026, 10, 3, 9, 0);   // local time, so the test holds in any time zone
  const at = (d: number, h: number) => new Date(2026, 10, d, h, 0).toISOString();
  assert.equal(recencyGroup(at(3, 1), now), 'Today');
  assert.equal(recencyGroup(at(2, 23), now), 'Yesterday');   // ten hours ago, but yesterday
  assert.equal(recencyGroup(at(28 - 31, 12), now), 'Previous 7 days');
  assert.equal(recencyGroup(new Date(2026, 9, 1).toISOString(), now), 'Older');
});

test('a closed exchange names its next session', () => {
  const nyse = EXCHANGES[1];
  // Saturday 2026-10-10 noon in New York: next open is Monday.
  assert.deepEqual(sessionState(nyse, new Date('2026-10-10T16:00:00Z')), { open: false, label: 'Opens Mon 09:30 local' });
  // Friday after the close.
  assert.equal(sessionState(nyse, new Date('2026-10-09T21:30:00Z')).label, 'Opens Mon 09:30 local');
  // Tuesday after the close.
  assert.equal(sessionState(nyse, new Date('2026-10-06T21:30:00Z')).label, 'Opens Wed 09:30 local');
});

test('a price quoted in hundredths is written in the main currency', () => {
  assert.equal(formatMoney(2734.5, 'GBp'), '£27.35'); // London quotes pence
  assert.equal(formatMoney(2734.5, 'GBP'), '£2,734.50');
  assert.equal(formatMoney('-120', 'ILA'), '−₪1.20');
  assert.equal(formatMoney(null, 'GBp'), 'Unavailable');
});

test('a day from the API reads the same in every time zone', () => {
  assert.equal(formatDay('2026-12-22'), '22 Dec 2026');
  assert.equal(formatDay('2026-01-01'), '1 Jan 2026');
  assert.equal(formatDay('unknown'), 'unknown');
});

test('a long day and a month are read in UTC, from a day, a time or a date', () => {
  assert.equal(formatLongDay('2008-09-30'), '30 September');
  assert.equal(formatLongDay('2008-09-30', true), '30 September 2008');
  assert.equal(formatLongDay(Date.UTC(2020, 2, 1)), '1 March');
  assert.equal(formatLongDay(new Date('2027-02-16T00:00:00Z')), '16 February');
  assert.equal(formatMonth('2026-07-01'), 'July');
  assert.equal(formatMonth('2008-04-01', 'short'), 'Apr');
});

test('rupees group by lakh and crore, dollars by thousands', () => {
  assert.equal(formatMoney(1042380, 'INR'), '₹10,42,380.00');
  assert.equal(formatMoney(25_532_400, 'INR', 0), '₹2,55,32,400');
  assert.equal(formatMoney(1042380), '$1,042,380.00');
});

test('every formatter says a missing value in words, never as a dash or a zero', () => {
  const said = [formatMoney, formatNumber, formatQuantity, formatSigned, formatPct, formatShare, formatSignedMoney, formatCompact].map((f) => f(null));
  assert.deepEqual(new Set(said), new Set([UNAVAILABLE]));
});

test('Indian amounts are in crore, and in lakh crore when they are large', () => {
  assert.equal(formatCrore(94017), '₹94,017 crore');
  assert.equal(formatCrore(-117775), '₹1.18 lakh crore');
  assert.equal(formatCrore(99_999.7), '₹1.00 lakh crore');
  assert.equal(formatCrore(1308949), '₹13.09 lakh crore');
});

test('dollars in words, from cents to trillions', () => {
  assert.deepEqual([0.06, 14.41, 640_592.12, 999_999.6, 1_000_000, 2_500_000, 37_523_289.82, 1_533_976_894].map(formatDollars),
    ['$0.06', '$14.41', '$640,592', '$1 million', '$1 million', '$2.5 million', '$37.5 million', '$1.5 billion']);
  assert.deepEqual([999_949_999_999, 999_950_000_000, 16_296_177_000_000, 1_094_000_000_000].map(formatDollars), ['$999.9 billion', '$1 trillion', '$16.3 trillion', '$1.09 trillion']);
});
