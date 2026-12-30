import Module from 'node:module';
import { before, test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement as h, type ReactElement } from 'react';
import { renderToStaticMarkup as html } from 'react-dom/server';
import type { BacktestResult, DrawdownEpisode, Extended, StrategyInfo, Summary } from '../../types/backtest';

// The chart draws only in a browser, and its package can't be loaded from here. An empty stand-in is enough.
const loader = Module as unknown as { _load: (id: string, ...rest: unknown[]) => unknown };
const load = loader._load;
loader._load = (id, ...rest) => (id === 'lightweight-charts' ? {} : load(id, ...rest));

let BacktestLab: typeof import('./BacktestLab').default;
let BacktestResults: typeof import('./BacktestResults').default;
let robustness: typeof import('./RobustnessPanels');
before(async () => {
  ({ default: BacktestLab } = await import('./BacktestLab'));
  ({ default: BacktestResults } = await import('./BacktestResults'));
  robustness = await import('./RobustnessPanels');
});

const text = (el: ReactElement) => html(el).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

const curve = { points: [], downsampled: false };
const summary = (more: Partial<Summary> = {}): Summary => ({
  ticker: 'X', strategy: 'ema_cross', interval: '1d', start: '2020-01-01 00:00:00', end: '2026-01-01 00:00:00', bars: 1500, years: 6,
  initial: 100000, final: 150000, total_return: 0.5, cagr: 0.07, volatility: 0.18, sharpe: 0.6, sortino: 0.8, calmar: 0.3,
  max_dd: -0.2, dd_bars: 40, dd_start: null, dd_end: null, exposure: 0.6, n_trades: 20, trades_per_year: 3, longs: 20, shorts: 0,
  win_rate: 0.4, avg_win: 9000, avg_loss: -3000, profit_factor: 1.5, payoff: 3, expectancy: 1800, best_trade: 21.4, worst_trade: -7.2,
  avg_bars_held: 22.4, win_streak: 3, loss_streak: 5, avg_mae: -3.1, exit_mix: {}, bh_total: 0.4, bh_cagr: 0.06, bh_max_dd: -0.4, bh_sharpe: 0.4,
  alpha_cagr: 0.01, ...more,
});
const extended = (more: Partial<Extended> = {}): Extended => ({
  ulcer_index: 7, ulcer_performance_index: 1, omega: 1.1, drawdowns: [], annual_returns: {},
  excursions: { avg_mae_winners: -2.1, avg_mae_losers: -5.4, avg_giveback_winners: 3.2 }, ...more,
});
const report = (s: Partial<Summary> = {}, e: Partial<Extended> = {}, more: Partial<BacktestResult> = {}) => h(BacktestResults, {
  currency: 'INR',
  result: {
    symbol: 'X', strategy: 'ema_cross', interval: '1d', range: 'max', range_clamped: false, params: {}, config: {}, benchmark_symbol: null,
    equity: curve, buy_hold: curve, drawdown: curve, rolling_sharpe: curve, trades: { rows: [], total: 0, truncated: false },
    monthly: [], bars: 1500, elapsed_ms: 900, summary: summary(s), extended: extended(e), ...more,
  },
});

test('a figure that is missing never keeps its unit', () => {
  const missing = { best_trade: null, worst_trade: null, avg_bars_held: null, volatility: null, exposure: null, expectancy: null };
  const said = text(report(missing, { excursions: { avg_mae_winners: null, avg_mae_losers: null, avg_giveback_winners: null } }));
  assert.match(said, /Best trade Unavailable/);
  assert.match(said, /Average time held Unavailable/);
  assert.doesNotMatch(said, /Unavailable(%| bars| of the time)|–/);
});

test('trade figures read None when there were no trades', () => {
  const none = { n_trades: 0, win_rate: 0, avg_win: 0, avg_loss: 0, profit_factor: 0, payoff: 0, expectancy: 0, best_trade: 0, worst_trade: 0, avg_bars_held: 0, win_streak: 0, loss_streak: 0, longs: 0, sharpe: 0 };
  const said = text(report(none, { excursions: {}, omega: 0 }));
  for (const label of ['Trades', 'Best trade', 'Worst trade', 'Win rate', 'Payoff ratio', 'Average time held', 'Sharpe']) {
    assert.match(said, new RegExp(`${label} None`), label);
  }
  assert.match(said, /winning trades None/);
});

test('no losing trades is an infinite payoff and no average loss', () => {
  const said = text(report({ win_rate: 1, payoff: null, avg_loss: 0 }, { excursions: { avg_mae_winners: -1, avg_giveback_winners: 1 } }));
  assert.match(said, /Payoff ratio ∞/);
  assert.match(said, /Average loss None/);
  assert.match(said, /losing trades None/);
});

test('a drop that has not recovered says Not yet', () => {
  const open: DrawdownEpisode = { start: '2025-01-02 00:00:00', trough: '2025-03-04 00:00:00', end: null, depth: -0.2, length_bars: 90, recovery_bars: null, recovered: false };
  const markup = html(report({}, { drawdowns: [open] }));
  assert.match(markup, />Not yet</);
  assert.doesNotMatch(markup, /–|still open/);
});

test('a trade shows its best and worst points in words, and gaps as empty cells', () => {
  const trade = { direction: 1, entry_time: '2026-01-11 00:00:00', entry_price: 100, exit_time: '2026-01-28 00:00:00', exit_price: 105, shares: 10, pnl: null, ret_pct: null, bars_held: 12, exit_reason: 'signal', mae_pct: null, mfe_pct: 6.1 };
  const markup = html(report({}, {}, { trades: { rows: [trade], total: 1, truncated: false } }));
  assert.match(markup, />Worst while open</);
  assert.match(markup, />Best while open</);
  assert.doesNotMatch(markup, /MAE|MFE/);
  assert.match(markup, />Exit signal</);
  assert.equal((markup.match(/class="sr-only"[^>]*>Unavailable</g) ?? []).length, 3);
});

test('robustness figures say None without trades and Unavailable when unknown', () => {
  const side = { summary: summary({ n_trades: 0, win_rate: 0, sharpe: 0 }), equity: curve };
  const said = text(h(robustness.OosPanel, { oos: { available: true, fraction: 0.3, in_sample: side } }));
  assert.match(said, /Win rate None/);
  assert.match(said, /Out-of-sample Unavailable/);
  assert.doesNotMatch(said, /–|Unavailable to/);
  const mc = html(h(robustness.MonteCarloPanel, { mc: { paths: 1000, trades_resampled: 20 } }));
  assert.doesNotMatch(mc, /text-(up|down|warn)/); // nothing is known, so nothing has a direction
});

test('the number of folds is one choice for the keyboard, and its boxes are big enough on a phone', () => {
  const strategy: StrategyInfo = { name: 'ema_cross', doc: '', engine: 'target', params: [{ name: 'fast', default: 12, type: 'int' }], costs: {} };
  const markup = html(h(BacktestLab, { base: { symbol: 'X', strategy: 'ema_cross', interval: '1d' }, strategy }));
  assert.match(markup, /role="radiogroup" aria-label="Folds"/);
  assert.match(markup, /aria-checked="true"[^>]*>5</);
  for (const box of markup.match(/<input type="number"[^>]*>/g) ?? []) assert.match(box, /min-h-11 .*text-body /);
});

test('a run without a single trade says so, instead of losing to buy and hold', () => {
  const said = text(report({ n_trades: 0, exposure: 0, cagr: 0, alpha_cagr: -0.06, final: 100000 }));
  assert.match(said, /The strategy never traded/);
  assert.doesNotMatch(said, /Buy and hold did better|became/);
});
