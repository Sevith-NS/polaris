import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Market } from '@/types/api';
import { breadthSentence, defaultUniverse, firstMarket, offeredOf, toggled } from './markets';

test('only India and the US show as saved, whatever else was picked before', () => {
  assert.deepEqual(offeredOf(['crypto', 'europe', 'india', 'us']), ['india', 'us']);
  assert.deepEqual(offeredOf(['us', 'fx']), ['us']);
  assert.deepEqual(offeredOf(['bonds']), []);
});

test('ticking keeps one order, so ticking twice leaves nothing to save', () => {
  assert.deepEqual(toggled(['india', 'us'], 'india'), ['us']);
  assert.deepEqual(toggled(['us'], 'india'), ['india', 'us']);
  assert.deepEqual(toggled(['us'], 'us'), []);
});

test('Home and Markets open on the same market, India for someone who chose both', () => {
  const opens = (saved: Market[]) => [firstMarket(saved), defaultUniverse(saved)];
  assert.deepEqual(opens(['india', 'us']), ['in', 'nifty50']);
  assert.deepEqual(opens(['india']), ['in', 'nifty50']);
  assert.deepEqual(opens(['us']), ['us', 'us_large']);
  assert.deepEqual(opens(['crypto', 'us']), ['us', 'us_large']);
  assert.deepEqual(opens(['crypto']), ['in', 'nifty50']);
  assert.deepEqual(opens([]), ['in', 'nifty50']);
});

test('how wide the day is reads right for one share, for many, and while prices still load', () => {
  const breadth = { universe: 'S&P 500 sector ETFs', scanned: 11, priced: 11, coverage_pct: 100, advancing: 1, declining: 10, unchanged: 0, partial: false, as_of: null };
  assert.equal(breadthSentence(breadth), 'Across S&P 500 sector ETFs, 1 is up and 10 are down.');
  assert.equal(breadthSentence({ ...breadth, universe: 'NSE stocks', scanned: 2000, priced: 1200, advancing: 1199, declining: 1, partial: true }), 'Across 1,200 of 2,000 NSE stocks, 1,199 are up and 1 is down.');
  assert.equal(breadthSentence({ ...breadth, advancing: 0, declining: 11 }), 'Across S&P 500 sector ETFs, all 11 are down.');
  assert.equal(breadthSentence({ ...breadth, advancing: 11, declining: 0 }), 'Across S&P 500 sector ETFs, all 11 are up.');
  assert.equal(breadthSentence({ ...breadth, advancing: 0, declining: 10, unchanged: 1 }), 'Across S&P 500 sector ETFs, none is up and 10 are down.');
});
