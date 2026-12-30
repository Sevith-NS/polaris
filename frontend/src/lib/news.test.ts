import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cleanTitle, covers, followed, mergeNews } from './news';
import type { NewsArticle } from '../types/intel';

const article = (title: string, published: string | null, more: Partial<NewsArticle> = {}): NewsArticle => ({
  title, published, link: 'https://example.com/story', source: 'Mint', sentiment: 'neutral', sentiment_score: 0, age_days: 0, ...more,
});

test('the companies news is read for are the holdings, then the lists, each once', () => {
  assert.deepEqual(followed(['TCS.NS', 'AAPL'], ['AAPL', 'NVDA', 'NVDA']), { symbols: ['TCS.NS', 'AAPL', 'NVDA'], total: 3 });
  assert.deepEqual(followed([], []), { symbols: [], total: 0 });
});

test('at most 10 are read, and how many there are is known', () => {
  const held = Array.from({ length: 8 }, (_, i) => `H${i}`);
  const { symbols, total } = followed(held, ['L0', 'L1', 'L2', 'L3', 'H1']);
  assert.deepEqual(symbols, [...held, 'L0', 'L1']);
  assert.equal(total, 12);
});

test('what the stories cover is said in words', () => {
  assert.equal(covers('real', 2, 3, 5), 'About your real holdings and your watchlists.');
  assert.equal(covers('paper', 2, 0, 2), 'About your paper portfolio.');
  assert.equal(covers('real', 0, 3, 3), 'About your watchlists.');
  assert.equal(covers('real', 9, 5, 14), 'About your real holdings and your watchlists. This covers 10 of the 14, largest holdings first.');
  assert.equal(covers('paper', 0, 12, 12), 'About your watchlists. This covers the first 10 of the 12.');
});

test('stories are merged newest first, and one without a time comes last', () => {
  const merged = mergeNews([
    { symbol: 'TCS.NS', articles: [article('Undated', null), article('Old', '2026-12-22T10:00:00+00:00')] },
    { symbol: 'AAPL', articles: [article('Newest', '2026-12-23T01:00:00-05:00'), article('Middle', '2026-12-23T05:00:00+00:00')] },
  ]);
  assert.deepEqual(merged.map((s) => s.title), ['Newest', 'Middle', 'Old', 'Undated']);
});

test('a story about two companies is shown once, with both', () => {
  const merged = mergeNews([
    { symbol: 'TCS.NS', articles: [article('IT shares slip as the rupee firms - Mint', '2026-12-22T10:00:00Z')] },
    { symbol: 'INFY.NS', articles: [article('IT shares slip, as the Rupee firms', '2026-12-22T11:00:00Z', { source: 'Bing News' }),
                                    article('IT shares slip as the rupee firms', '2026-12-22T09:00:00Z')] },
  ]);
  assert.equal(merged.length, 1);
  assert.deepEqual(merged[0].symbols, ['TCS.NS', 'INFY.NS']);
  assert.equal(merged[0].published, '2026-12-22T11:00:00Z');
});

test('headlines in other scripts are told apart', () => {
  const merged = mergeNews([{ symbol: 'TCS.NS', articles: [article('टीसीएस का मुनाफा बढ़ा', null), article('इंफोसिस का मुनाफा घटा', null)] }]);
  assert.equal(merged.length, 2);
});

test('the outlet is taken off the end of a title only when it is that outlet', () => {
  assert.equal(cleanTitle({ title: 'Margins ease - Mint', source: 'Mint' }), 'Margins ease');
  assert.equal(cleanTitle({ title: 'Margins ease - for now', source: 'Mint' }), 'Margins ease - for now');
  assert.equal(cleanTitle({ title: 'Margins ease - Mint', source: null }), 'Margins ease - Mint');
});
