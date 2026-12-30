import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement as h, type ComponentProps } from 'react';
import { renderToStaticMarkup as html } from 'react-dom/server';
import type { QuantSignals } from '@/types/quant';
import { KeyStats, PlanSummary } from './PlanPanels';
import { rewardWords, stopWords, volumeWords } from './planWords';

test('the stop says how far it really is from the entry, in typical daily moves', () => {
  // 43 rupees at 24.1 a day. The engine's own 2.0 is where it starts, before recent lows move the stop.
  assert.equal(stopWords({ entry: 1405, stop_loss: 1362, side: 'long' }, 24.1), '1.8 typical daily moves below');
  assert.equal(stopWords({ entry: 1405, stop_loss: 1429.1, side: 'short' }, 24.1), '1.0 typical daily moves above');
  assert.equal(stopWords({ entry: 1405, stop_loss: 1362, side: 'long' }, undefined), undefined);
  // The API rounds to two decimals, so a tiny daily move is too rough to measure with.
  assert.equal(stopWords({ entry: 0.52, stop_loss: 0.46, side: 'long' }, 0.03), undefined);
  assert.equal(stopWords({ entry: 0, stop_loss: 0, side: 'long' }, 0), undefined);
});

test('a target is measured against the risk', () => {
  assert.equal(rewardWords(1.5), '1.5 times the risk');
  assert.equal(rewardWords(null), undefined);
});

test('volume names its unit and the session it is from', () => {
  const at = Date.parse('2026-12-23T20:00:00Z') / 1000; // the 23rd in New York, already the 24th in Mumbai
  assert.deepEqual(volumeWords('AAPL', { regularMarketVolume: 5_200_000, regularMarketTime: at }), { value: '5.2M shares', session: 'on 23 Dec 2026' });
  assert.deepEqual(volumeWords('RELIANCE.NS', { regularMarketVolume: 5_200_000 }), { value: '5.2M shares', session: undefined });
  assert.deepEqual(volumeWords('RELIANCE.NS', {}), { value: 'Unavailable', session: undefined });
  // Yahoo counts a coin's volume in money over a day, and gives 0 for currencies, which have none.
  assert.deepEqual(volumeWords('BTC-USD', { regularMarketVolume: 5_200_000, regularMarketTime: at }), { value: '5.2M', session: undefined });
  assert.deepEqual(volumeWords('USDINR=X', { regularMarketVolume: 0, regularMarketTime: at }), { value: 'Unavailable', session: undefined });
});

const quant = (levels: Partial<QuantSignals['levels']>): QuantSignals => ({
  symbol: 'RELIANCE.NS', composite_score: 0.1,
  levels: { entry: 1405, stop_loss: 1362, target_1: 1470, target_2: 1525, r_multiple_1: 1.5, r_multiple_2: 2.8, atr_stop_mult: 2, side: 'long', ...levels },
  indicators: { atr_14: 24.1 } as QuantSignals['indicators'],
});
const text = (markup: string) => markup.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const plan = (props: Partial<ComponentProps<typeof PlanSummary>>) => html(h(PlanSummary, {
  quant: quant({}), currency: 'INR', size: { quantity: 268, riskBase: 11524, costBase: 376540, cappedByCash: false }, baseCurrency: 'INR', riskPct: 1,
  onTrade: () => {}, canTrade: true, assetClass: 'Equity', ...props,
}));

test('the plan card speaks in plain words', () => {
  const card = text(plan({}));
  for (const words of ['Long, for a rising price', '₹1,405.00 limit order', '1.8 typical daily moves below', '1.5 times the risk', '268 shares', '−₹11,524.00']) {
    assert.ok(card.includes(words), words);
  }
  assert.doesNotMatch(card, /ATR|\dR\b/);
});

test('a plan that can not be sized says so without a loss in red', () => {
  const none = plan({ size: null });
  assert.match(text(none), /Size at the entry price Unavailable At risk if stopped Unavailable/);
  assert.doesNotMatch(none, /text-down|−/);
  const gaps = text(plan({ size: null, quant: quant({ entry: null, stop_loss: null, target_1: null, r_multiple_1: null }) }));
  assert.match(gaps, /Entry Unavailable Stop Unavailable Target 1 Unavailable Target 2 ₹1,525\.00/);
  assert.doesNotMatch(text(plan({ size: null, sizing: true })), /Unavailable/); // still on its way
  const falling = text(plan({ size: null, quant: quant({ side: 'short', stop_loss: 1448 }) }));
  assert.match(falling, /Short, for a falling price/);
  assert.match(falling, /1\.8 typical daily moves above/);
  assert.match(falling, /Unavailable no short selling on paper/);
});

test('key stats wait for the quote instead of calling it unavailable', () => {
  const stats = (quote: ComponentProps<typeof KeyStats>['quote']) => text(html(h(KeyStats, { symbol: 'RELIANCE.NS', quote, currency: 'INR' })));
  assert.doesNotMatch(stats(undefined), /Unavailable/);
  assert.match(stats({ previousClose: null, fiftyTwoWeekHigh: 1676 }), /Previous close Unavailable 52-week high ₹1,676\.00 52-week low Unavailable Volume Unavailable/);
});
