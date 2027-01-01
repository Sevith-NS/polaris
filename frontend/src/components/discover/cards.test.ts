import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement as h, type ReactElement } from 'react';
import { renderToStaticMarkup as html } from 'react-dom/server';
import type { DiscoverCard, LevelRow } from '@/types/discover';
import IdeaCard from './IdeaCard';
import LevelCard from './LevelCard';
import UniversePicker from './UniversePicker';

const words = (el: ReactElement) => html(el).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const spark = Array.from({ length: 30 }, (_, i) => 100 - i / 10);

const row: LevelRow = {
  symbol: 'AAPL', name: 'Apple Inc.', currency: 'USD', price: 231.4, level: 226.77, timeframe: 'daily', side: 'support',
  distance_pct: -2, distance_sigmas: 1.1, touches: 4, last_touch_bars: 15, last_touch_label: '3w ago', strength: 74, score: 81,
  confluence: false, flipped: false, daily_sigma_pct: 1.8, reason: 'support 226.77 on the daily · 4 touches · last 3w ago · 2.0% away (1.1σ)', spark,
};
const level = (more: Partial<LevelRow> = {}) => words(h(LevelCard, { row: { ...row, ...more } }));

test('a level says each fact once, without a Greek letter', () => {
  const said = level();
  assert.match(said, /1\.1 typical daily moves away/);
  assert.match(said, /Last touched 3w ago/);
  assert.ok(!said.includes('σ'));
  for (const fact of [/Support/gi, /touches/g, /226\.77/g, /3w ago/g, /2\.0%/g]) assert.equal(said.match(fact)?.length, 1, String(fact));
});

test('a level shows one timeframe', () => {
  const chips = (more: Partial<LevelRow>) => level(more).match(/Daily and weekly|Daily|Weekly/g);
  assert.deepEqual(chips({}), ['Daily']);
  assert.deepEqual(chips({ timeframe: 'weekly' }), ['Weekly']);
  assert.deepEqual(chips({ confluence: true }), ['Daily and weekly']);
  assert.deepEqual(chips({ timeframe: 'weekly', confluence: true }), ['Daily and weekly']);
});

test('a level and an idea say what their line covers and how far it moved', () => {
  const card: DiscoverCard = {
    symbol: 'AAPL', name: 'Apple Inc.', price: 231.4, change_1d_pct: 0.8, currency: 'USD', tags: [], spark,
    metrics: { rsi_14: null, ret_5d_pct: null, ret_1y_pct: null, vol_ann_pct: null, above_sma200: null },
  };
  assert.match(level(), /Last 30 trading days, ▼ Down −2\.90%/);
  assert.match(words(h(IdeaCard, { card })), /Last 30 trading days, ▼ Down −2\.90%/);
  assert.ok(!words(h(IdeaCard, { card: { ...card, spark: [231.4] } })).includes('trading day'));
});

test('the picker is called List', () => {
  assert.match(html(h(UniversePicker, { universes: [], value: 'x', onChange: () => {} })), /<label[^>]*>List<\/label>/);
});
