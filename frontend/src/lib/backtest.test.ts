import assert from 'node:assert/strict';
import { test } from 'node:test';
import { exitWords, num, pct, ratio, shortDate, signedPct, strategyLabel } from './backtest';

test('a strategy shows a plain name, never its id', () => {
  assert.equal(strategyLabel('ema_cross'), 'Moving average crossover (EMA)');
  assert.equal(strategyLabel('sma_cross'), 'Moving average crossover (SMA)');
  assert.equal(strategyLabel('buyhold'), 'Buy and hold');
});

test('a strategy added later on the server still reads as words', () => {
  assert.equal(strategyLabel('gap_and_go'), 'Gap and go');
});

test('backtest figures use the same minus and rounding as the rest of the app', () => {
  assert.deepEqual([pct(-0.3456, 1), pct(0.5), pct(null)], ['−34.6%', '50.00%', 'Unavailable']);
  assert.deepEqual([signedPct(0.1234), signedPct(-0.1234), signedPct(-0.00001)], ['+12.34%', '−12.34%', '0.00%']);
  assert.deepEqual([num(-1.2), num(1234.5, 1), num(undefined)], ['−1.20', '1,234.5', 'Unavailable']);
});

test('a ratio is infinite only when the server says so', () => {
  // null is the server's infinity: no losing trades. A field it never sent isn't known.
  assert.deepEqual([ratio(null), ratio(undefined), ratio(1.5)], ['∞', 'Unavailable', '1.50']);
});

test('a day in a report reads like the days elsewhere, and a missing one says so', () => {
  assert.deepEqual([shortDate('2026-01-11 00:00:00'), shortDate(null)], ['11 Jan 2026', 'Unavailable']);
});

test('why a trade closed is said in words, and a reason we do not know stays as it is', () => {
  const said = ['signal', 'stop', 'L1:stop-gap', 'L2:trail', 'L2:trail-gap', 'L1:target', 'L2:time', 'end-of-data', 'L2:end-of-data', 'margin call'].map(exitWords);
  assert.deepEqual(said, ['Exit signal', 'Stop', 'Stop, after a gap', 'Trailing stop', 'Trailing stop, after a gap', 'Target', 'Time limit', 'End of the data', 'End of the data', 'margin call']);
});
