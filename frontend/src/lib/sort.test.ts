import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nextSort, readSort, sortOptions, sortRows, writeSort } from './sort';

const KEYS = ['symbol', 'value', 'pnl'] as const;

test('a sort is read from the address, and an unknown one is ignored', () => {
  assert.deepEqual(readSort('value', KEYS), { key: 'value', dir: 'asc' });
  assert.deepEqual(readSort('-pnl', KEYS), { key: 'pnl', dir: 'desc' });
  assert.deepEqual([readSort(null, KEYS), readSort('', KEYS), readSort('price', KEYS), readSort('-', KEYS)], [null, null, null, null]);
  assert.equal(writeSort({ key: 'pnl', dir: 'desc' }), '-pnl');
  assert.equal(writeSort({ key: 'symbol', dir: 'asc' }), 'symbol');
});

test('numbers sort with the largest first, names from A, and a third press goes back to the usual order', () => {
  assert.deepEqual(nextSort(null, 'value'), { key: 'value', dir: 'desc' });
  assert.deepEqual(nextSort({ key: 'value', dir: 'desc' }, 'value'), { key: 'value', dir: 'asc' });
  assert.equal(nextSort({ key: 'value', dir: 'asc' }, 'value'), null);
  assert.deepEqual(nextSort(null, 'symbol', 'asc'), { key: 'symbol', dir: 'asc' });
  assert.deepEqual(nextSort({ key: 'symbol', dir: 'asc' }, 'symbol', 'asc'), { key: 'symbol', dir: 'desc' });
  assert.equal(nextSort({ key: 'symbol', dir: 'desc' }, 'symbol', 'asc'), null);
  assert.deepEqual(nextSort({ key: 'value', dir: 'asc' }, 'pnl'), { key: 'pnl', dir: 'desc' });
});

test('a picker offers every column both ways, with the same values the address holds', () => {
  assert.deepEqual(sortOptions([{ id: 'symbol', label: 'Symbol', first: 'asc' }, { id: 'value', label: 'Value' }]), [
    { value: 'symbol', label: 'Symbol, A to Z' }, { value: '-symbol', label: 'Symbol, Z to A' },
    { value: '-value', label: 'Value, highest first' }, { value: 'value', label: 'Value, lowest first' },
  ]);
});

const rows = [
  { id: 'a', symbol: 'TCS.NS', pnl: '-120.5' }, { id: 'b', symbol: 'aapl', pnl: null },
  { id: 'c', symbol: 'INFY.NS', pnl: '900' }, { id: 'd', symbol: 'BTC-USD', pnl: '900' },
];
const of = (r: (typeof rows)[number], key: string) => (key === 'pnl' ? r.pnl : r.symbol);
const order = (spec: string | null) => sortRows(rows, readSort(spec, KEYS), of).map((r) => r.id).join('');

test('numbers that arrive as text sort as numbers, and equal rows keep their order', () => {
  assert.equal(order('-pnl'), 'cdab');
});

test('a missing value is always last, whichever way the column is sorted', () => {
  assert.equal(order('pnl'), 'acdb');
  assert.equal(order('-pnl').at(-1), 'b');
});

test('names sort without regard to capitals', () => {
  assert.equal(order('symbol'), 'bdca');
  assert.equal(order('-symbol'), 'acdb');
});

test('without a sort the rows stay as they came, and the original list is never changed', () => {
  assert.equal(sortRows(rows, null, of), rows);
  order('-pnl');
  assert.equal(rows.map((r) => r.id).join(''), 'abcd');
});
