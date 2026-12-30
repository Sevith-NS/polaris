"use client";
import type { ReactNode } from 'react';
import { AlertTriangle, CheckCircle2, Scale } from '@/components/ui/icons';
import { Panel } from '@/components/PageHeader';
import { Change } from '@/components/ui/Change';
import { ScrollX } from '@/components/ui/ScrollX';
import clsx from 'clsx';
import { Blank } from './Blank';
import { fmtBig, fmtPrice } from './format';
import type { Failed, Fundamentals } from '../../types/intel';
import { formatList, formatNumber, formatPct, formatShare } from '../../lib/format';

function ScoreBar({ label, value, max = 25 }: { label: string; value: number; max?: number }) {
  const pct = Math.min(value / max, 1) * 100;
  return (
    <div className="flex items-center gap-2 py-0.5">
      <span className="w-24 shrink-0 text-caption capitalize text-fg-3">{label.replace('_', ' ')}</span>
      <div className="h-1.5 flex-1 overflow-hidden bg-white/[0.06]">
        <div className="h-full bg-fg-2" style={{ width: `${pct}%` }} />
      </div>
      <span className="w-8 text-right text-caption tabular text-fg-2">{value}/{max}</span>
    </div>
  );
}

const cell = (value: number | null, text: string): ReactNode => (value === null ? <Blank /> : text);

/**
 * Fundamental X-ray: health score, 5-year statement trajectory, red/green
 * flags, and valuation computed from raw statements vs the stock's own history.
 * Honest footer states what is NOT covered (concalls, MD&A, pledge data).
 */
export default function FundamentalsPanel({ data, currency }: { data: Fundamentals | Failed | null | undefined; currency: string | null }) {
  if (!data) return null;
  if ('error' in data) {
    return (
      <Panel title="Fundamental X-ray">
        <p className="text-body-sm text-fg-2">{data.error}</p>
      </Panel>
    );
  }

  const { health, years, trends, valuation: val, red_flags, green_flags, quarterly_momentum: qm } = data;
  const gaps = years.some((y) => [y.revenue, y.net_income, y.net_margin, y.roe, y.cash_conversion, y.debt_to_equity].some((v) => v === null));

  return (
    <Panel
      title="Fundamental X-ray"
      aside={(
        <span className="flex items-center gap-3">
          <span>Health <span className="text-body-sm font-medium text-fg">{health.score}</span> of 100</span>
          <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/20 bg-white/[0.08] text-body font-bold text-fg">
            <span className="sr-only">Grade</span> {health.grade}
          </span>
        </span>
      )}
    >
      <p className="mb-4 max-w-prose text-body-sm text-fg-2">
        Worked out from the company’s own yearly statements, {years.length} years of them.
      </p>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.4fr_1fr]">
        {/* Left: trajectory table + score components */}
        <div>
          <div className="mb-3">
            {Object.entries(health.components).map(([k, v]) => (
              <ScoreBar key={k} label={k} value={v as number} />
            ))}
          </div>

          <ScrollX label="Yearly figures">
            <table className="w-full border-collapse text-table">
              <thead>
                <tr className="border-b border-line text-left text-caption text-fg-3">
                  <th scope="col" className="py-2 pr-3 font-medium">Year</th>
                  <th scope="col" className="py-2 pr-3 font-medium">Revenue</th>
                  <th scope="col" className="py-2 pr-3 font-medium">Net profit</th>
                  <th scope="col" className="py-2 pr-3 font-medium">Net margin</th>
                  <th scope="col" className="py-2 pr-3 font-medium">Return on equity</th>
                  <th scope="col" className="py-2 pr-3 font-medium">Cash flow to profit</th>
                  <th scope="col" className="py-2 font-medium">Debt to equity</th>
                </tr>
              </thead>
              <tbody className="whitespace-nowrap">
                {years.map((y) => (
                  <tr key={y.fiscal_year} className="border-b border-line">
                    <td className="py-1.5 pr-3 font-semibold text-fg">{y.fiscal_year}</td>
                    <td className="py-1.5 pr-3 tabular text-fg-2">{cell(y.revenue, fmtBig(y.revenue, y.currency))}</td>
                    <td className="py-1.5 pr-3 tabular text-fg-2">{cell(y.net_income, fmtBig(y.net_income, y.currency))}</td>
                    <td className="py-1.5 pr-3 tabular text-fg-2">{cell(y.net_margin, formatShare(y.net_margin))}</td>
                    <td className="py-1.5 pr-3 tabular text-fg-2">
                      {cell(y.roe, formatShare(y.roe))}
                    </td>
                    <td className="py-1.5 pr-3 tabular text-fg-2">
                      {cell(y.cash_conversion, `${formatNumber(y.cash_conversion, 2)}×`)}
                    </td>
                    <td className="py-1.5 tabular text-fg-2">
                      {cell(y.debt_to_equity, `${formatNumber(y.debt_to_equity, 2)}×`)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </ScrollX>
          <p className="mt-2 text-caption text-fg-3">
            Cash flow to profit is the cash the business brought in for each unit of profit it reported.
            {gaps && ' An empty cell means the figure wasn’t reported, or can’t be worked out, as after a loss.'}
          </p>

          <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-caption text-fg-3">
            {trends.revenue_cagr_pct !== null && (
              <span>Yearly revenue growth over {trends.window_years} years <Change pct={trends.revenue_cagr_pct} className="font-medium" /></span>
            )}
            {trends.profit_cagr_pct !== null && (
              <span>Yearly profit growth <Change pct={trends.profit_cagr_pct} className="font-medium" /></span>
            )}
            {qm?.revenue_yoy !== undefined && (
              <span>Revenue growth last quarter <Change pct={qm.revenue_yoy} className="font-medium" /></span>
            )}
            {qm?.net_income_yoy !== undefined && (
              <span>Profit growth last quarter <Change pct={qm.net_income_yoy} className="font-medium" /></span>
            )}
          </div>
        </div>

        {/* Right: valuation + flags */}
        <div className="space-y-4">
          <div className="rounded-xl well p-3">
            <div className="mb-2 flex items-center gap-1.5 text-caption font-semibold text-fg-3">
              <Scale size={11} /> Valuation vs its own history
            </div>
            <div className="mb-2 flex flex-wrap items-end gap-x-3 gap-y-1">
              <div>
                <div className="text-caption text-fg-3">P/E{val.eps_basis && ` on ${val.eps_basis === 'TTM' ? 'the last 12 months' : val.eps_basis}`}</div>
                <div className={clsx('font-bold tabular text-fg', val.pe === null ? 'text-body-sm' : 'text-h4')}>{formatNumber(val.pe, 1)}</div>
              </div>
              {val.premium_to_own_history_pct !== null && (
                <span className="rounded-md bg-white/[0.06] px-1.5 py-0.5 text-caption font-bold tabular text-fg-2">
                  {formatPct(val.premium_to_own_history_pct, 1)} vs {formatNumber(val.pe_hist_avg, 1)} avg
                </span>
              )}
            </div>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-lg bg-white/[0.06] py-1.5">
                <div className="text-caption text-fg-3">P/B</div>
                <div className="text-body-sm font-semibold tabular text-fg">{formatNumber(val.pb, 2)}</div>
              </div>
              <div className="rounded-lg bg-white/[0.06] py-1.5">
                <div className="text-caption text-fg-3">EV/EBITDA</div>
                <div className="text-body-sm font-semibold tabular text-fg">{formatNumber(val.ev_ebitda, 1)}</div>
              </div>
              <div className="rounded-lg bg-white/[0.06] py-1.5">
                <div className="text-caption text-fg-3">At average P/E</div>
                <div className="text-body-sm font-semibold tabular text-fg">{fmtPrice(val.fair_price_at_hist_pe, currency)}</div>
              </div>
            </div>
            <p className="mt-2 text-caption leading-relaxed text-fg-2">{val.verdict}</p>
          </div>

          {red_flags.length > 0 && (
            <div>
              <div className="mb-1.5 flex items-center gap-1.5 text-caption font-semibold text-down">
                <AlertTriangle size={11} /> Red flags
              </div>
              <div className="space-y-1.5">
                {red_flags.map((f, i) => (
                  <div key={i} className="rounded-lg border border-down/15 bg-down/5 p-2">
                    <div className="flex items-center gap-1.5 text-caption font-semibold text-fg">
                      {f.title}
                      {f.severity === 'high' && <span className="rounded bg-down/15 px-1 text-caption font-bold text-down">high</span>}
                    </div>
                    <p className="mt-0.5 text-caption leading-relaxed text-fg-2">{f.detail}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {green_flags.length > 0 && (
            <div>
              <div className="mb-1.5 flex items-center gap-1.5 text-caption font-semibold text-up">
                <CheckCircle2 size={11} /> Green flags
              </div>
              <div className="space-y-1.5">
                {green_flags.map((f, i) => (
                  <div key={i} className="rounded-lg border border-up/15 bg-up/5 p-2">
                    <div className="text-caption font-semibold text-fg">{f.title}</div>
                    <p className="mt-0.5 text-caption leading-relaxed text-fg-2">{f.detail}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <p className="mt-4 border-t border-line pt-2 text-caption leading-relaxed text-fg-3">
        {data.not_covered?.length ? `This automated check doesn’t cover ${formatList(data.not_covered)}, so read those yourself. ` : ''}
        The figures come from the company’s filings, as Yahoo Finance lists them. The valuation also uses the market price.
        This is paper-trading research, not investment advice.
      </p>
    </Panel>
  );
}
