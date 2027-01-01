import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sortRows } from '@/lib/sort';
import { listQuery, sortValue, type WatchKey } from './order';

const quotes = {
  A: { symbol: 'A', regularMarketPrice: 10, regularMarketChangePercent: -1 },
  B: { symbol: 'B', regularMarketPrice: 5, regularMarketChangePercent: 2 },
  C: { symbol: 'C', unknown: true },
};
const closes = { A: [10, 12], B: [10, 9] };
const order = (key: WatchKey, dir: 'asc' | 'desc') =>
  sortRows(['B', 'C', 'A'], { key, dir }, (s, k) => sortValue(s, k, quotes, closes)).join('');

test('a watchlist sorts by symbol, by today and by the month, with unknown ones last', () => {
  assert.equal(order('symbol', 'asc'), 'ABC');
  assert.equal(order('today', 'desc'), 'BAC');
  assert.equal(order('today', 'asc'), 'ABC');
  assert.equal(order('month', 'desc'), 'ABC');
  assert.equal(order('month', 'asc'), 'BAC');
});

test('the sort stays when the list changes', () => {
  assert.equal(listQuery('?list=w1&sort=-today', 'w2'), '?list=w2&sort=-today');
  assert.equal(listQuery('?list=w1&sort=-today', null), '?sort=-today');
  assert.equal(listQuery('?list=w1', null), '');
  assert.equal(listQuery('', 'w2'), '?list=w2');
});
