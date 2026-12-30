import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup as html } from 'react-dom/server';
import FreshnessNote from './FreshnessNote';

test('the date note is readable, and says so when the data is old', () => {
  const text = (el: Parameters<typeof html>[0]) => html(el).replace(/<[^>]+>/g, '');
  const note = h(FreshnessNote, { asOf: '2026-12-22' });
  assert.equal(text(note), 'As of 22 Dec 2026');
  assert.match(html(note), /text-fg-2/);
  assert.equal(text(h(FreshnessNote, { asOf: '2026-12-18', freshness: { stale: true, as_of_age_days: 6 } })),
    'Old data. The newest prices are from 18 Dec 2026, 6 days ago');
});
