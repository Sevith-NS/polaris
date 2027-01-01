import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement as h } from 'react';
import { renderToStaticMarkup as html } from 'react-dom/server';
import { PathnameContext, SearchParamsContext } from 'next/dist/shared/lib/hooks-client-context.shared-runtime';
import type { ScreenMatch, ScreenRunResponse } from '@/types/discover';
import { ScreenResults } from './DiscoverView';
import { countOf } from './universe';

const match = (symbol: string, price: number, rsi: number | null, gap: number): ScreenMatch => ({
  symbol, name: `${symbol} Limited`, price, change_1d_pct: gap, currency: 'INR', spark: [], values: { rsi_14: rsi, gap_pct: gap }, volume_confirmed: true,
});
const run: ScreenRunResponse = {
  screen: { id: 'x', name: 'Gap up', category: 'Trend', description: '', conditions: '', direction: 'long', horizon: 'swing', volume_confirmed: true },
  universe: 'nifty50', universe_label: 'NIFTY 50', currency: 'INR', as_of: '2026-12-23', computed_at: '', scanned: 50, parsed: 50, matched: 3,
  as_of_age_days: 1, stale: false, columns: [{ key: 'rsi_14', label: 'RSI (14)' }, { key: 'gap_pct', label: 'Gap to 52-week high %' }],
  matches: [match('AAA', 30, 61.5, 1.2), match('BBB', 10, null, 3), match('CCC', 20, 70, 2)],
};
const show = (query = '') => {
  const markup = html(h(PathnameContext.Provider, { value: '/markets/screens' },
    h(SearchParamsContext.Provider, { value: new URLSearchParams(query) }, h(ScreenResults, { run }))));
  return {
    markup, order: [...markup.matchAll(/class="ticker[^"]*">([A-Z]+)</g)].map((m) => m[1]).join(' '),
    line: markup.match(/3 of 50 match\. ([^<]*)</)?.[1],
  };
};

test('screen results are listed A to Z until a column is picked, and the line says which', () => {
  const said = (query: string) => { const { order, line } = show(query); return `${order}, ${line}`; };
  assert.equal(said(''), 'AAA BBB CCC, Listed A to Z, not ranked.');
  assert.equal(said('sort=-symbol'), 'CCC BBB AAA, Sorted by symbol, Z to A.');
  assert.equal(said('sort=-last'), 'AAA CCC BBB, Sorted by last price, highest first.');
  assert.equal(said('sort=today'), 'AAA CCC BBB, Sorted by the day&#x27;s change, lowest first.');
  assert.equal(said('sort=-rsi_14'), 'CCC AAA BBB, Sorted by RSI (14), highest first.');
  assert.equal(said('sort=-gap_pct'), 'BBB CCC AAA, Sorted by gap to 52-week high, highest first.');
  assert.equal(said('sort=macd'), 'AAA BBB CCC, Listed A to Z, not ranked.');
});

test('every column sorts, and a phone reads the extra ones under the name', () => {
  const { markup } = show('sort=-gap_pct');
  assert.equal(markup.match(/<th scope="col"[^>]*><button/g)?.length, 5);
  assert.equal(markup.match(/aria-sort/g)?.length, 1);
  const lines = [...markup.matchAll(/<span class="[^"]*sm:hidden[^"]*">(.*?)<\/a>/g)].map((m) => m[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
  assert.deepEqual(lines, ['RSI (14) Unavailable Gap to 52-week high 3.0%', 'RSI (14) 70.0 Gap to 52-week high 2.0%', 'RSI (14) 61.5 Gap to 52-week high 1.2%']);
});

test('a list of shares counts stocks, and one that also holds funds or coins counts symbols', () => {
  const lists = [{ id: 'nifty50', label: 'NIFTY 50', group: 'India', count: 50 }, { id: 'crypto', label: 'Crypto Majors', group: 'Crypto', count: 20 }];
  assert.equal(countOf(50, lists, 'nifty50'), '50 stocks');
  assert.equal(countOf(1, lists, 'nifty50'), '1 stock');
  assert.equal(countOf(20, lists, 'crypto'), '20 symbols');
  assert.equal(countOf(1, lists, 'gone'), '1 symbol');
});
