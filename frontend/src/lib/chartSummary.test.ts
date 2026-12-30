import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { UTCTimestamp } from 'lightweight-charts';
import { chartSummary } from './chartSummary';

const bar = (time: string, low: number, high: number, close: number) => ({ time, low, high, close });

test('a chart in one sentence: the change, the low and the high', () => {
  const bars = [bar('2026-01-01', 95, 105, 100), bar('2026-06-01', 80, 101, 90), bar('2026-12-24', 108, 131.5, 112.5)];
  assert.equal(chartSummary('TCS.NS', bars),
    'TCS.NS rose 12.50% from 1 Jan 2026 to 24 Dec 2026, with a low of 80.00 and a high of 131.50.');
  assert.equal(chartSummary('TCS.NS', bars.slice(0, 2)),
    'TCS.NS fell 10.00% from 1 Jan 2026 to 1 Jun 2026, with a low of 80.00 and a high of 105.00.');
});

test('a price that ends where it began did not change', () => {
  const flat = [bar('2026-01-01', 99, 101, 100), bar('2026-01-02', 99, 101, 100.001)];
  assert.equal(chartSummary('TCS.NS', flat), 'TCS.NS didn’t change from 1 Jan 2026 to 2 Jan 2026, with a low of 99.00 and a high of 101.00.');
});

test('intraday bars carry the clock of their exchange, and a small coin keeps its digits', () => {
  const at = (h: number, m: number) => (Date.UTC(2026, 11, 24, h, m) / 1000) as UTCTimestamp;
  const bars = [{ time: at(3, 45), low: 0.000019, high: 0.00002, close: 0.00002 }, { time: at(4, 0), low: 0.000019, high: 0.000022, close: 0.000022 }];
  assert.equal(chartSummary('PEPE', bars, 'Asia/Kolkata'),
    'PEPE rose 10.00% from 24 Dec 2026, 09:15 to 24 Dec 2026, 09:30, with a low of 0.00001900 and a high of 0.00002200.');
});

test('nothing to say about fewer than two bars', () => {
  assert.equal(chartSummary('TCS.NS', []), undefined);
  assert.equal(chartSummary('TCS.NS', [bar('2026-01-01', 1, 1, 1)]), undefined);
});
