'use client';

import { useState, type ReactNode } from 'react';
import clsx from 'clsx';
import { ArrowDownRight, ArrowUpRight, Layers, ListOrdered, Ruler, TrendingUp } from '@/components/ui/icons';
import { Change } from '@/components/ui/Change';
import { ScrollX } from '@/components/ui/ScrollX';
import type { BacktestResult, MonthlyRow, Num, TradeRow } from '../../types/backtest';
import { dateRange, exitWords, money, num, pct, ratio, shortDate, signedPct, toneFor } from '../../lib/backtest';
import { formatMoney, formatNumber, formatPct, formatShare, UNAVAILABLE } from '../../lib/format';
import { Blank } from '../intel/Blank';
import EquityChart from './EquityChart';
import { tint } from '../../lib/theme';

/* ------------------------------------------------------------------ atoms */

const NONE = 'None';

/** A table cell: the figure, or an empty cell when it isn't known. */
const cell = (v: Num | undefined, text: string) => (v === null || v === undefined ? <Blank /> : text);

const asPct = (v: Num) => (v === null || v === undefined ? null : v * 100);

function Stat({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1 lg:px-5 lg:first:pl-0">
      <dt className="text-caption text-fg-3">{label}</dt>
      <dd className="text-body font-medium tabular text-fg">{children}</dd>
    </div>
  );
}

/**
 * The answer first: did the rules beat simply holding, and at what cost. A
 * positive return that lost to buy and hold is not a win, so the headline is
 * the comparison, not the return.
 */
function Verdict({ result, currency }: { result: BacktestResult; currency: string | null }) {
  const s = result.summary;
  const gap = s.alpha_cagr;
  const headline = !s.n_trades ? 'The strategy never traded.'
    : gap === null || gap === undefined || s.bh_cagr === null || s.bh_cagr === undefined
    ? 'There is no buy and hold comparison for this range.'
    : gap > 0.0005 ? `The strategy beat buy and hold by ${formatNumber(gap * 100, 1)} points a year.`
    : gap < -0.0005 ? `Buy and hold did better, by ${formatNumber(-gap * 100, 1)} points a year.`
    : 'The strategy matched buy and hold.';
  return (
    <section aria-labelledby="bt-verdict" className="glass rounded-xl p-5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="rounded-md border border-warn/50 bg-warn/10 px-1.5 py-0.5 text-micro uppercase text-warn">In-sample</span>
        <span className="text-caption text-fg-3">
          {dateRange(s.start, s.end)} · {num(s.years, 1)} years · {formatNumber(result.bars, 0)} bars
        </span>
      </div>
      <h3 id="bt-verdict" className="mt-3 text-h4 text-fg">{headline}</h3>
      <p className="mt-1 max-w-prose text-body-sm text-fg-2">
        {s.n_trades ? (
          <>
            {money(s.initial, currency)} became {money(s.final, currency)} with the
            strategy{s.exposure !== null && `, which was in the market ${pct(s.exposure, 0)} of the time`}.
          </>
        ) : 'Its rules found nothing to trade in this range. Try a longer range, other parameters, or another strategy.'}
      </p>
      <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-4 border-t border-line pt-4 sm:grid-cols-3 lg:flex lg:flex-wrap lg:divide-x lg:divide-line">
        <Stat label="Strategy, a year"><Change pct={asPct(s.cagr)} /></Stat>
        <Stat label="Buy and hold, a year"><Change pct={asPct(s.bh_cagr)} /></Stat>
        <Stat label="Worst drop"><Change pct={asPct(s.max_dd)} /></Stat>
        <Stat label="Buy and hold worst drop"><Change pct={asPct(s.bh_max_dd)} /></Stat>
        <Stat label="Sharpe">{s.n_trades ? num(s.sharpe) : NONE}</Stat>
        <Stat label="Trades">{!s.n_trades ? NONE : `${s.n_trades}${s.win_rate === null ? '' : ` · ${pct(s.win_rate, 0)} won`}`}</Stat>
      </dl>
      <p className="mt-4 text-caption text-fg-3">
        In-sample means these figures come from the same history the rules are judged on, so they flatter
        the rules. Robustness shows the part held out of sight.
      </p>
    </section>
  );
}

/** `hint` explains the word in the open: a hover title never shows on a phone. */
function Line({ label, value, tone, hint }: {
  label: string; value: string; tone?: string; hint?: string;
}) {
  return (
    <div className="py-1">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-caption text-fg-2">{label}</span>
        <span className={clsx('text-right text-caption font-medium tabular', value === UNAVAILABLE || value === NONE ? 'text-fg-3' : tone ?? 'text-fg')}>
          {value}
        </span>
      </div>
      {hint && <p className="text-caption text-fg-3">{hint}</p>}
    </div>
  );
}

function Card({ title, icon, children }: {
  title: string; icon?: React.ReactNode; children: React.ReactNode;
}) {
  return (
    <div className="rounded-xl well p-4">
      <h4 className="mb-2 flex items-center gap-1.5 border-b border-line pb-2 text-caption text-fg-3">
        {icon} {title}
      </h4>
      {children}
    </div>
  );
}

/* ------------------------------------------------------- monthly returns */

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
                'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * Colour scaled against the best and worst month in THIS run, not a fixed
 * range: a scale pinned to ±10% renders an intraday strategy's whole grid a
 * uniform grey, and one pinned to ±1% renders a decade of daily bars solid.
 * It stops at half strength, so the white figures on top stay easy to read.
 */
function monthTint(value: Num, extreme: number): string | undefined {
  if (value === null || value === undefined || !Number.isFinite(value)) return undefined;
  const weight = Math.min(Math.abs(value) / (extreme || 1), 1) * 44 + 6;
  return tint(value >= 0 ? 'var(--green)' : 'var(--red)', Math.round(weight));
}

function MonthlyGrid({ rows }: { rows: MonthlyRow[] }) {
  if (!rows.length) {
    return <p className="text-caption text-fg-3">Not enough history for a monthly grid.</p>;
  }
  const extreme = rows.reduce((m, r) => {
    const vals = Object.values(r.months).filter((v): v is number => typeof v === 'number');
    return Math.max(m, ...vals.map(Math.abs), 0);
  }, 0);

  return (
    <ScrollX label="Monthly returns" className="-mx-1">
      <table className="w-full min-w-[640px] border-separate border-spacing-[2px] text-caption tabular">
        <thead>
          <tr className="text-fg-3">
            <th className="text-left font-normal">Year</th>
            {MONTHS.map((m) => <th key={m} className="font-normal">{m}</th>)}
            <th className="font-normal">Year</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.year}>
              <td className="pr-1 text-left text-fg-2">{row.year}</td>
              {MONTHS.map((m) => {
                const v = row.months[m];
                return (
                  <td
                    key={m}
                    className="rounded px-1 py-1 text-center text-fg"
                    style={{ background: monthTint(v, extreme) }}
                  >
                    {cell(v, formatNumber((v ?? 0) * 100, 1))}
                  </td>
                );
              })}
              <td className={clsx('rounded border border-line px-1 py-1 text-center font-semibold',
                                  toneFor(row.total))}>
                {cell(row.total, formatNumber((row.total ?? 0) * 100, 1))}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-1.5 px-1 text-caption text-fg-3">Figures are percent returns.</p>
    </ScrollX>
  );
}

/* ------------------------------------------------------------- trade log */

const PAGE = 25;

function TradeTable({ trades, currency }: {
  trades: { rows: TradeRow[]; total: number; truncated: boolean }; currency: string | null;
}) {
  const [shown, setShown] = useState(PAGE);
  if (!trades.rows.length) {
    return <p className="text-caption text-fg-3">This strategy took no trades on these bars.</p>;
  }
  // Newest first: the most recent trades are the ones being reasoned about.
  const ordered = [...trades.rows].reverse();

  return (
    <div>
      <ScrollX label="Trades">
        <table className="w-full min-w-[800px] text-caption tabular">
          <thead>
            <tr className="border-b border-line text-left text-caption text-fg-3">
              <th className="py-1.5 pr-2 font-normal">Side</th>
              <th className="py-1.5 pr-2 font-normal">Entry</th>
              <th className="py-1.5 pr-4 text-right font-normal">Price</th>
              <th className="py-1.5 pr-2 font-normal">Exit</th>
              <th className="py-1.5 pr-4 text-right font-normal">Price</th>
              <th className="py-1.5 pr-2 text-right font-normal">Bars</th>
              <th className="py-1.5 pr-2 text-right font-normal">Return</th>
              <th className="py-1.5 pr-2 text-right font-normal">P&amp;L</th>
              <th className="py-1.5 pr-2 text-right font-normal">Worst while open</th>
              <th className="py-1.5 pr-4 text-right font-normal">Best while open</th>
              <th className="py-1.5 font-normal">Exit reason</th>
            </tr>
          </thead>
          <tbody>
            {ordered.slice(0, shown).map((t, i) => (
              <tr key={`${t.entry_time}-${i}`} className="border-b border-line/50">
                <td className="py-1.5 pr-2">
                  <span className={t.direction > 0 ? 'text-up' : 'text-down'}>
                    {t.direction > 0 ? 'Long' : 'Short'}
                  </span>
                </td>
                <td className="whitespace-nowrap py-1.5 pr-2 text-fg-2">{shortDate(t.entry_time)}</td>
                <td className="py-1.5 pr-4 text-right text-fg-2">{formatMoney(t.entry_price, currency)}</td>
                <td className="whitespace-nowrap py-1.5 pr-2 text-fg-2">{shortDate(t.exit_time)}</td>
                <td className="py-1.5 pr-4 text-right text-fg-2">{formatMoney(t.exit_price, currency)}</td>
                <td className="py-1.5 pr-2 text-right text-fg-3">{t.bars_held}</td>
                <td className={clsx('py-1.5 pr-2 text-right font-semibold', toneFor(t.ret_pct))}>
                  {cell(t.ret_pct, formatPct(t.ret_pct))}
                </td>
                <td className={clsx('py-1.5 pr-2 text-right', toneFor(t.pnl))}>
                  {cell(t.pnl, money(t.pnl, currency))}
                </td>
                <td className="py-1.5 pr-2 text-right text-down/80">
                  {cell(t.mae_pct, formatPct(t.mae_pct, 1))}
                </td>
                <td className="py-1.5 pr-4 text-right text-up/80">
                  {cell(t.mfe_pct, formatPct(t.mfe_pct, 1))}
                </td>
                <td className="py-1.5 text-caption text-fg-3">{exitWords(t.exit_reason)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </ScrollX>
      <p className="mt-2 text-caption text-fg-3">
        Worst and best while open are the furthest the price went against the trade and for it before it closed.
      </p>
      <div className="mt-2 flex items-center justify-between text-caption text-fg-3">
        <span>
          Showing {Math.min(shown, ordered.length)} of {trades.total}
          {trades.truncated && ' (log capped at 2,000)'}
        </span>
        {shown < ordered.length && (
          <button
            type="button"
            onClick={() => setShown((s) => s + PAGE * 4)}
            className="min-h-11 rounded-sm border border-white/25 px-3 py-1 text-fg-2 transition-colors hover:text-fg lg:min-h-0 lg:px-2"
          >
            Show more
          </button>
        )}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- report */

export default function BacktestResults({ result, currency }: {
  result: BacktestResult; currency: string | null;
}) {
  const s = result.summary;
  const e = result.extended;
  // An index with too few days in common comes back as an empty object.
  const bench = e.benchmark?.beta === undefined ? undefined : e.benchmark;
  const ex = e.excursions;
  // The server sends 0 for these when nothing traded, which would read as a result.
  const traded = (text: string) => (s.n_trades ? text : NONE);
  // Left out when no trade ended that way, null when it can't be worked out.
  const points = (v: Num | undefined, text: string) => (v === undefined ? NONE : text);

  return (
    <div className="space-y-4">
      <Verdict result={result} currency={currency} />

      <div className="glass space-y-4 rounded-xl p-5">
      {/* ---- Equity curve + drawdown ---- */}
      <div className="rounded-xl well p-3">
        <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2 px-1">
          <h4 className="text-body-sm font-medium text-fg">Growth against buy and hold</h4>
          <span className="text-caption text-fg-3">
            Solid line the strategy, dashed buy and hold, red how far below its last high
            {result.equity.downsampled && ' · thinned for display'}
          </span>
        </div>
        <EquityChart
          equity={result.equity}
          buyHold={result.buy_hold}
          drawdown={result.drawdown}
          interval={result.interval}
          height={340}
        />
      </div>

      {/* ---- Statistics ---- */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
        <Card title="Return" icon={<TrendingUp size={12} />}>
          <Line label="Total return" value={signedPct(s.total_return)} tone={toneFor(s.total_return)} />
          <Line label="Return a year" value={signedPct(s.cagr)} tone={toneFor(s.cagr)} />
          <Line label="Against buy and hold, a year" value={signedPct(s.alpha_cagr)} tone={toneFor(s.alpha_cagr)} />
          <Line label="Volatility, a year" value={pct(s.volatility)} />
          <Line label="Best trade" value={traded(formatPct(s.best_trade))} tone={toneFor(s.best_trade)} />
          <Line label="Worst trade" value={traded(formatPct(s.worst_trade))} tone={toneFor(s.worst_trade)} />
        </Card>

        <Card title="Risk" icon={<ArrowDownRight size={12} />}>
          <Line label="Sharpe" value={traded(num(s.sharpe))} hint="Return for each unit of ups and downs" />
          <Line label="Sortino" value={traded(num(s.sortino))} hint="The same, counting only the downs" />
          <Line label="Calmar" value={traded(num(s.calmar))} hint="Yearly return divided by the worst drop" />
          <Line label="Ulcer index" value={traded(num(e.ulcer_index, 1))} hint="How deep the drops were and how long they lasted" />
          <Line label="Martin ratio" value={traded(num(e.ulcer_performance_index))} hint="Yearly return divided by the ulcer index" />
          <Line label="Omega" value={traded(ratio(e.omega))} hint="All the gains divided by all the losses" />
        </Card>

        <Card title="Trades" icon={<ListOrdered size={12} />}>
          <Line label="Win rate" value={traded(pct(s.win_rate, 1))} />
          <Line label="Payoff ratio" value={traded(ratio(s.payoff))} hint="Average win divided by average loss" />
          <Line label="Average result" value={traded(money(s.expectancy, currency))} tone={toneFor(s.expectancy)} />
          <Line label="Average win" value={s.win_rate === 0 ? NONE : traded(money(s.avg_win, currency))} />
          <Line label="Average loss" value={s.win_rate === 1 ? NONE : traded(money(s.avg_loss, currency))} />
          <Line label="Longest run" value={traded(`${s.win_streak} won, ${s.loss_streak} lost`)} />
          <Line label="Average time held" value={traded(s.avg_bars_held === null ? UNAVAILABLE : `${num(s.avg_bars_held, 1)} bars`)} />
          <Line label="Long and short" value={traded(`${s.longs} and ${s.shorts}`)} />
        </Card>

        <Card title="While trades were open" icon={<Ruler size={12} />}>
          <Line
            label="Worst point, winning trades" value={points(ex.avg_mae_winners, formatPct(ex.avg_mae_winners, 1))}
            tone="text-down/80"
            hint="How far the average winner went against you first. A stop closer than this would have closed many of them."
          />
          <Line label="Worst point, losing trades" value={points(ex.avg_mae_losers, formatPct(ex.avg_mae_losers, 1))} tone="text-down/80" />
          <Line
            label="Profit handed back" value={points(ex.avg_giveback_winners, formatShare(ex.avg_giveback_winners))}
            hint="From the best price to the exit, on the average winner"
          />
          {bench ? (
            <>
              <Line label={`Beta against ${result.benchmark_symbol}`} value={num(bench.beta)} hint="How much it moved when the index moved 1%" />
              <Line label="Alpha, a year" value={signedPct(bench.alpha_annual)} tone={toneFor(bench.alpha_annual)} hint="Return the index doesn’t explain" />
              <Line label="Correlation" value={traded(num(bench.correlation))} hint="1 moves exactly with the index, 0 has no link" />
            </>
          ) : (
            <Line label="Comparison with an index" value={UNAVAILABLE} />
          )}
        </Card>
      </div>

      {/* ---- Drawdowns ---- */}
      <Card title="Deepest drawdowns" icon={<ArrowDownRight size={12} />}>
        {e.drawdowns.length === 0 ? (
          <p className="text-caption text-fg-3">The strategy never fell below an earlier high.</p>
        ) : (
          <ScrollX label="Drawdowns">
            <table className="w-full min-w-[520px] text-caption tabular">
              <thead>
                <tr className="border-b border-line text-left text-caption text-fg-3">
                  <th className="py-1.5 pr-2 font-normal">Depth</th>
                  <th className="py-1.5 pr-2 font-normal">Started</th>
                  <th className="py-1.5 pr-2 font-normal">Low</th>
                  <th className="py-1.5 pr-2 font-normal">Recovered</th>
                  <th className="py-1.5 pr-2 text-right font-normal">Time below its high</th>
                  <th className="py-1.5 text-right font-normal">Low to recovery</th>
                </tr>
              </thead>
              <tbody>
                {e.drawdowns.map((d, i) => (
                  <tr key={i} className="border-b border-line/50">
                    <td className="py-1.5 pr-2 font-semibold text-down">{pct(d.depth, 1)}</td>
                    <td className="py-1.5 pr-2 text-fg-2">{shortDate(d.start)}</td>
                    <td className="py-1.5 pr-2 text-fg-2">{shortDate(d.trough)}</td>
                    <td className="py-1.5 pr-2 text-fg-2">
                      {d.recovered ? shortDate(d.end) : 'Not yet'}
                    </td>
                    <td className="py-1.5 pr-2 text-right text-fg-3">{d.length_bars} bars</td>
                    <td className="py-1.5 text-right text-fg-3">
                      {d.recovery_bars === null ? 'Not yet' : `${d.recovery_bars} bars`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </ScrollX>
        )}
      </Card>

      {/* ---- Monthly returns ---- */}
      <Card title="Monthly returns" icon={<Layers size={12} />}>
        <MonthlyGrid rows={result.monthly} />
      </Card>

      {/* ---- Trade log ---- */}
      <Card title="Trade log" icon={<ArrowUpRight size={12} />}>
        <TradeTable trades={result.trades} currency={currency} />
      </Card>
      </div>
    </div>
  );
}
