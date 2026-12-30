import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement as h, type ReactElement } from 'react';
import { renderToStaticMarkup as html } from 'react-dom/server';
import type { AnalystEvent, RulesEvent, SummaryEvent } from '../../types/agents';
import { ToastProvider } from '../ui/Toast';
import AnalystCards from './AnalystCards';
import DeskNotes from './DeskNotes';
import RulesPanel from './RulesPanel';
import SummaryPanel from './SummaryPanel';

const said = (el: ReactElement) => html(el).replace(/<[^>]+>/g, '|').replace(/&#x27;/g, "'").replace(/\|+/g, '|');

const RULES: RulesEvent = {
  type: 'rules', label: 'Your rules', account_currency: 'INR', currency: 'INR', risk_pct: 1, side: 'long', entry: 1405, stop: 1362,
  equity: 1042310, cash: 700000, existing_position: null, risk: null, top_weights: null,
  shares: 242, risk_amount: 10406, position_value: 340010, pct_of_equity_after: 44.2, capped_by_cash: false, notes: [],
};
const HELD = { shares: 85, average_price: 1295, market_value: 120742.5, pct_of_equity: 11.6, unrealized_pct: 9.7 };
const UNSIZED = { shares: null, risk_amount: null, position_value: null, pct_of_equity_after: null };
const rules = (more: Partial<RulesEvent> = {}) => said(h(RulesPanel, { rules: { ...RULES, ...more } }));

test('a sized plan shows its numbers', () => {
  const text = rules();
  assert.match(text, /Plan side\|Long\|/);
  assert.match(text, /Shares at your risk\|242\|/);
  assert.match(text, /At risk if stopped\|−₹10,406\.00\|/);
  assert.match(text, /Share of portfolio after\|44\.2%\|/);
});

test('no plan and no size are said in words', () => {
  const text = rules({ side: null, entry: null, stop: null, ...UNSIZED });
  assert.match(text, /Plan side\|No plan\|/);
  assert.match(text, /Entry \/ stop\|No plan\|/);
  for (const label of ['Shares at your risk', 'At risk if stopped', 'Position value', 'Share of portfolio after']) {
    assert.ok(text.includes(`${label}|Not sized|`), label);
  }
  assert.doesNotMatch(text, /–|—|−|Unavailable/);
});

test('what you already hold reads as a sentence', () => {
  assert.match(rules({ existing_position: HELD }), /You already hold 85 \(11\.6% of your paper portfolio\)\. The share above includes them\./);
  // Without a size there is no share above, and a holding with no price has no percent.
  const text = rules({ existing_position: { ...HELD, market_value: null, pct_of_equity: null }, ...UNSIZED });
  assert.match(text, /You already hold 85\.\|/);
  assert.doesNotMatch(text, /The share above/);
});

const SUMMARY: SummaryEvent = {
  type: 'summary', label: 'Desk summary', summary: 'Cash flow is steady.', going_well: null, could_go_wrong: null,
  disagreement: null, what_to_watch: [], plan_explained: null,
};
const NEWS = [1, 2].map((i) => ({ title: `Headline ${i}`, outlet: 'Mint', published: '2026-12-23T06:00:00Z', link: `https://example.com/${i}` }));

test('the summary lists the headlines the AI read and says what had no data', () => {
  const el = h(SummaryPanel, { summary: SUMMARY, sources: { profile: null, news: NEWS }, engines: { quant: true, fundamentals: false } });
  assert.match(said(el), /Written from 2 headlines/);
  assert.match(html(el), /href="https:\/\/example\.com\/2"/);
  assert.match(said(el), /The AI had no data for company accounts/);
});

test('a run saved before headlines were listed shows none, and keeps its disclaimer', () => {
  const text = said(h(SummaryPanel, { summary: SUMMARY, engines: { quant: true } }));
  assert.doesNotMatch(text, /Written from|had no data/);
  assert.match(text, /not investment advice/);
});

test('an analyst card starts with its name, with no gap for an icon', () => {
  const card: AnalystEvent = { type: 'analyst', role: 'news', label: 'News Analyst', report: 'Quiet.', score: 0, confidence: 0.6, key_points: [], flags: [] };
  assert.doesNotMatch(html(h(AnalystCards, { cards: [card], pending: true })), /<span[^>]*><\/span>(News|Technical) Analyst/);
});

test('an analyst that could not answer shows why, and no made-up score', () => {
  const card: AnalystEvent = { type: 'analyst', role: 'news', label: 'News Analyst', report: '', score: 0, confidence: 0, key_points: [], flags: [], error: 'Not available right now.' };
  const text = said(h(AnalystCards, { cards: [card], pending: false }));
  assert.match(text, /Not available right now\./);
  assert.doesNotMatch(text, /0\.00|0%/);
});

test("desk notes sit one level under the page's own heading", () => {
  const markup = html(h(ToastProvider, null, h(DeskNotes, { symbol: 'TCS.NS' })));
  assert.match(markup, /<h2 id="desk-notes-h"/);
  assert.match(markup, /role="radio"[^>]*>TCS\.NS</);
  assert.match(markup, /aria-label="Reload desk notes"/);
});
