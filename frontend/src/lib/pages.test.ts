import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isPageName, matchPages, PAGES } from './pages';

const found = (query: string) => matchPages(query).map((p) => p.label);

test('an empty box lists every page once', () => {
  assert.deepEqual(found('  '), ['Home', 'Markets', 'Movers', 'Ideas', 'Levels', 'Screens', 'Portfolio', 'Performance', 'Activity', 'Risk',
    'Journal', 'Allocation', 'Watchlists', 'News', 'Alerts', 'Institutions', 'Order book', 'FII and DII', 'Short interest', 'Global flows', 'Your fund', 'Learn', 'Settings', 'Brokers']);
  assert.equal(new Set(PAGES.map((p) => p.href)).size, PAGES.length);
});

test('a page is found by the start of its name, in any case', () => {
  assert.deepEqual(found('sett'), ['Settings']);
  assert.deepEqual(found(' WATCH '), ['Watchlists']);
  assert.deepEqual(found('ettings'), []); // the middle of a word isn't a match
});

test('a page is found by its other common names', () => {
  assert.deepEqual(found('holdings'), ['Portfolio']);
  assert.deepEqual(found('orders'), ['Activity']);
  assert.deepEqual(found('screener'), ['Screens']);
  assert.deepEqual(found('gain'), ['Movers']);
  assert.deepEqual(found('price al'), ['Alerts']); // two words
  assert.deepEqual(found('notes'), ['Journal']); // the start of the second one, in "desk notes"
  assert.deepEqual(found('hedge'), ['Institutions', 'Short interest', 'Your fund', 'Learn']);
  for (const q of ['big money', 'whale', 'owners', '13f']) assert.deepEqual(found(q), ['Institutions'], q);
  for (const q of ['bets on', 'shorts']) assert.deepEqual(found(q), ['Short interest'], q); // what it was called before
  assert.deepEqual(found('india'), ['Institutions', 'FII and DII']);
  for (const q of ['2008', 'pound', 'satyam', 'scenario']) assert.deepEqual(found(q), ['Your fund'], q);
});

test('names come before other names', () => {
  // Portfolio is also known as positions, so it matches twice and is listed once. The pound is a story in Your fund.
  assert.deepEqual(found('po'), ['Portfolio', 'Your fund']);
  assert.deepEqual(found('al').slice(0, 2), ['Allocation', 'Alerts']);
  assert.deepEqual(found('pr'), ['Alerts', 'Settings']); // price alerts, preferences
});

test('only a whole page name counts as one', () => {
  assert.equal(isPageName(' Settings '), true);
  assert.equal(isPageName('news'), true);
  assert.equal(isPageName('setting'), false);
  assert.equal(isPageName('holdings'), false); // a company can be called that
  assert.equal(isPageName(''), false);
});

test('a company or ticker matches no page', () => {
  for (const q of ['reliance', 'AAPL', 'BTC-USD', 'zzz']) assert.deepEqual(found(q), [], q);
});
