import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement as h, type ReactElement } from 'react';
import { renderToStaticMarkup as html } from 'react-dom/server';
import type { DeepAnalysis, Fundamentals, Technical } from '../../types/intel';
import { AiDeepDive } from './AiDeepDive';
import { ReadingsPanel } from './DeepAnalysisSection';
import FundamentalsPanel from './FundamentalsPanel';

const text = (el: ReactElement) => html(el).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

const year = (more = {}) => ({
  fiscal_year: 2025, currency: 'INR', revenue: 9.6e12, net_income: 6.9e11, net_margin: 7.2, roe: 9.1,
  cash_conversion: 1.2, debt_to_equity: 0.44, ...more,
});
const fundamentals = (more: Partial<Fundamentals> = {}): Fundamentals => ({
  health: { score: 71, grade: 'B', components: { growth: 14 } }, years: [year()],
  trends: { window_years: 3, revenue_cagr_pct: 4.8, profit_cagr_pct: 2.2 },
  valuation: { pe: 24.1, pb: 2.1, ev_ebitda: 12.4, pe_hist_avg: 25.9, premium_to_own_history_pct: -6.9, fair_price_at_hist_pe: 1526, eps_basis: 'TTM', verdict: 'Close to its average.' },
  red_flags: [], green_flags: [], ...more,
});
const technical: Technical = {
  phase: 'accumulation', phase_note: 'Near the low end.', price: 1420.5, pos_52w: 0.61, volume_read: 'diverging', volume_note: 'Volume fell.',
  support: { near: 1362, major: 1290 }, resistance: { near: 1470, major: 1561 },
};
const deep = (more: Partial<DeepAnalysis> = {}): DeepAnalysis => ({
  symbol: 'X', fundamentals: fundamentals(), technical,
  readings: { pillars: { fundamentals: 0.4, valuation: null, technicals: 0.2, quant: 0.1, news: -0.3 } },
  narrative: null, narrative_at: null, ...more,
});

test('a year with a gap leaves the cell empty, says so to a screen reader and explains it once', () => {
  const gap = fundamentals({ years: [year({ fiscal_year: 2024, revenue: null, net_margin: null, roe: null, cash_conversion: null, debt_to_equity: null }), year()] });
  const markup = html(h(FundamentalsPanel, { data: gap, currency: 'INR' }));
  const row = markup.split('<tr')[2]; // the heading row comes first
  assert.equal((row.match(/class="sr-only"[^>]*>Unavailable</g) ?? []).length, 5);
  assert.doesNotMatch(row, /–|Unavailable%|Unavailable×/);
  assert.equal((markup.match(/An empty cell/g) ?? []).length, 1);
  assert.doesNotMatch(html(h(FundamentalsPanel, { data: fundamentals(), currency: 'INR' })), /An empty cell/);
});

test('every heading in the yearly table says it heads a column', () => {
  const markup = html(h(FundamentalsPanel, { data: fundamentals(), currency: 'INR' }));
  assert.equal((markup.match(/<th scope="col"/g) ?? []).length, 7);
});

test('a missing valuation says Unavailable on its own', () => {
  const none = { pe: null, pb: null, ev_ebitda: null, pe_hist_avg: null, premium_to_own_history_pct: null, fair_price_at_hist_pe: null, eps_basis: null, verdict: 'No live price.' };
  const said = text(h(FundamentalsPanel, { data: fundamentals({ valuation: none }), currency: 'INR' }));
  assert.equal((said.match(/Unavailable/g) ?? []).length, 4); // P/E, P/B, EV/EBITDA and the price at the average P/E
  assert.doesNotMatch(said, /–|null/);
});

test('an ordinary return on equity and volume are not marked as doubtful', () => {
  assert.doesNotMatch(html(h(FundamentalsPanel, { data: fundamentals(), currency: 'INR' })), /text-warn/);
  assert.doesNotMatch(html(h(ReadingsPanel, { data: deep(), currency: 'INR' })), /text-warn/);
});

test('a missing place in the year is never 0%', () => {
  const at = (pos_52w: number | null) => text(h(ReadingsPanel, { data: deep({ technical: { ...technical, pos_52w } as Technical }), currency: 'INR' }));
  assert.match(at(0.61), /61% of the way up/);
  assert.match(at(0), /0% of the way up/);
  assert.match(at(null), /52-week range Unavailable/);
  assert.doesNotMatch(at(null), /\d% of the way|Unavailable%/);
});

test('without enough price history the readings say why', () => {
  const said = text(h(ReadingsPanel, { data: deep({ technical: { error: 'It takes 120 trading days.' } }), currency: 'INR' }));
  assert.match(said, /It takes 120 trading days\./);
});

test('the deep dive says the day it was written like every other day', () => {
  const data = deep({ narrative: { one_liner: 'Steady.' }, narrative_at: '2026-12-22' });
  assert.match(text(h(AiDeepDive, { symbol: 'X', data })), /Written 22 Dec 2026/);
});

test('only a direction is green or red, never a grade, a ratio or a comparison', () => {
  const data = fundamentals({
    health: { score: 91, grade: 'A', components: { growth: 24, safety: 3 } },
    years: [year({ roe: 25, cash_conversion: 0.3, debt_to_equity: 4 })],
    trends: { window_years: 3, revenue_cagr_pct: 12.4, profit_cagr_pct: -3.1 },
    valuation: { ...fundamentals().valuation, premium_to_own_history_pct: 41.2 },
  });
  const markup = html(h(FundamentalsPanel, { data, currency: 'INR' }));
  assert.doesNotMatch(markup, /--green|--red/);
  assert.deepEqual((markup.match(/text-(up|down)\b/g) ?? []).sort(), ['text-down', 'text-up']); // the two growth figures
  assert.match(text(h(FundamentalsPanel, { data, currency: 'INR' })), /3 years ▲ Up \+12\.40% Yearly profit growth ▼ Down −3\.10%/);
});
