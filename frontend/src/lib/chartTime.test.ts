import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { UTCTimestamp } from 'lightweight-charts';
import { barTime, tickTime, zoneNote } from './chartTime';

const YEAR = 0, MONTH = 1, DAY = 2, TIME = 3;   // lightweight-charts' TickMarkType
const utc = (...t: [number, number, number, number, number]) => (Date.UTC(...t) / 1000) as UTCTimestamp;

test('an intraday bar shows the time at its own exchange', () => {
  const mumbaiOpen = utc(2026, 11, 24, 3, 45);
  assert.equal(barTime(mumbaiOpen, 'Asia/Kolkata'), '24 Dec 2026, 09:15');
  assert.equal(tickTime(mumbaiOpen, TIME, 'Asia/Kolkata'), '09:15');
  assert.equal(tickTime(mumbaiOpen, DAY, 'Asia/Kolkata'), '24');
});

test('summer time is handled', () => {
  assert.equal(tickTime(utc(2026, 11, 24, 14, 30), TIME, 'America/New_York'), '09:30');
  assert.equal(tickTime(utc(2026, 6, 1, 13, 30), TIME, 'America/New_York'), '09:30');
});

test('a daily bar is a date, the same one in every zone', () => {
  assert.equal(barTime('2026-12-24', 'America/New_York'), '24 Dec 2026');
  assert.equal(tickTime('2026-12-24', DAY, 'America/New_York'), '24');
  assert.equal(tickTime('2026-12-01', MONTH, null), 'Dec');
  assert.equal(tickTime('2026-01-01', YEAR, null), '2026');
});

test('with no known zone the time is UTC and says so', () => {
  assert.equal(barTime(utc(2026, 11, 24, 3, 45), null), '24 Dec 2026, 03:45 UTC');
});

test('the note under a chart names the city whose clock it uses', () => {
  assert.equal(zoneNote('Asia/Kolkata'), 'Times are in Mumbai time.');
  assert.equal(zoneNote('America/New_York'), 'Times are in New York time.');
  assert.equal(zoneNote('UTC'), 'Times are in UTC.');
  assert.equal(zoneNote(null), 'Times are in UTC.');
});
