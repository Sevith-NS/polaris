import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement as h, type ReactElement } from 'react';
import { renderToStaticMarkup as html } from 'react-dom/server';
import { HoldingCard } from '../intel/HoldingsIntel';
import { realTotals } from '../../lib/real';
import type { HoldingIntel } from '../../types/intel';
import { RateChips } from './BrokerNotes';

/** The text of an element, without the parts hidden from a screen reader. */
const says = (el: ReactElement) => html(el).replace(/<span aria-hidden="true"[^>]*>.*?<\/span>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

test('the exchange rate of a total is shown with its age', () => {
  const asOf = new Date(Date.now() - 5 * 60_000).toISOString();
  const totals = { ...realTotals([]), base: 'INR', value: 20000, rates: [{ currency: 'USD', rate: 84.92, asOf }] };
  assert.equal(says(h(RateChips, { totals })), '1 USD = ₹84.92, 5m ago');
  assert.equal(says(h(RateChips, { totals: { ...totals, value: null } })), ''); // no total, so nothing used it
});

const intel: HoldingIntel = {
  symbol: 'RELIANCE.NS', company: 'Reliance Industries Limited', health_score: 71, health_grade: 'B', red_flag_count: 0, top_red_flag: null,
  valuation_premium_pct: null, phase: 'accumulation', news_stance: 'neutral', news_rating: 54, top_headline: null, readings: [] as never,
};

test('a checked holding says what its grade, news and trend are in plain words', () => {
  const card = says(h(HoldingCard, { h: intel }));
  assert.match(card, /Health B/);
  assert.match(card, /News neutral, 54 of 100/);
  assert.match(card, /Basing/);
  assert.doesNotMatch(card, /Accumulation|\/100|teardown/i);
  assert.match(says(h(HoldingCard, { h: { ...intel, news_stance: null, news_rating: null } })), /No recent news/);
});

test('its link opens the tab the checks come from', () => {
  assert.match(html(h(HoldingCard, { h: intel })), /href="\/s\/RELIANCE\.NS\?tab=fundamentals"[^>]*>Open fundamentals</);
});

test('a holding that could not be checked says so', () => {
  assert.equal(says(h(HoldingCard, { h: { symbol: 'NEWCO.NS', error: 'No statements found.' } })), 'NEWCO.NS We couldn’t check this one. No statements found.');
});
