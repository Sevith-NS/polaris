import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup as html } from 'react-dom/server';
import { PriceCell } from './PriceCell';
import { QuotesNote } from './QuotesNote';

const words = (props: Parameters<typeof PriceCell>[0]) => html(h(PriceCell, props)).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const quote = { symbol: 'HAL.NS', regularMarketPrice: 4720.5, currency: 'INR' };

test('an old price says so in words, not only in colour', () => {
  assert.equal(words({ q: { ...quote, stale: true }, failed: false }), '₹4,720.50 Old price');
  assert.equal(words({ q: quote, failed: false }), '₹4,720.50');
});

test('an old price says when it is from, when that is known', () => {
  const at = Date.UTC(2026, 11, 22, 10) / 1000;
  assert.match(words({ q: { ...quote, stale: true, regularMarketTime: at }, failed: false }), /^₹4,720\.50 From 22 Dec, \d\d:\d\d$/);
});

test('a London price quoted in pence shows in pounds', () => {
  assert.equal(words({ q: { symbol: 'VOD.L', regularMarketPrice: 71.2, currency: 'GBp' }, failed: false }), '£0.712');
  assert.equal(words({ q: { symbol: 'AZN.L', regularMarketPrice: 11842, currency: 'GBp' }, failed: false }), '£118.42');
});

test('a price that could not be had says Unavailable, and one on its way says nothing yet', () => {
  assert.equal(words({ q: { symbol: 'BTCUSDT.BINANCE', unknown: true }, failed: false }), 'Unavailable');
  assert.equal(words({ q: undefined, failed: true }), 'Unavailable');
  assert.equal(words({ q: undefined, failed: false }), '');
});

test('a failed refresh is said once, with the time of the numbers still shown', () => {
  const at = Date.UTC(2026, 11, 24, 6);
  const state = (more: object) => ({ data: undefined, error: null, loading: false, updatedAt: null, reload: () => {}, ...more });
  const note = (prices: object, list?: object) => html(h(QuotesNote, { prices: state(prices), list: list && state(list) }));
  const old = { data: {}, error: new Error('down'), updatedAt: at };
  assert.equal(note({ data: {}, updatedAt: at }, { data: {} }), '');
  assert.equal(note(old, old).match(/These are from/g)?.length, 1);
  assert.match(note({ data: {}, updatedAt: at }, old), /These are from/);
  assert.match(note({ error: new Error('down') }, { data: {} }), /role="alert".*Couldn&#x27;t load the prices/);
});
