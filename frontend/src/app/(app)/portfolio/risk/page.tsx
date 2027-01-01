'use client';

import { useMemo } from 'react';
import HoldingsIntel from '@/components/intel/HoldingsIntel';
import { EmptyState, ErrorState, LoadingBlock, StaleNote } from '@/components/ui/States';
import { usePortfolio } from '@/context/PortfolioContext';
import { apiPost } from '@/lib/api';
import { formatList, formatMoney, formatNumber, formatPct, formatShare } from '@/lib/format';
import { RISK_MAX, riskRequest } from '@/lib/positions';
import { usePostQuery } from '@/lib/useApi';

type Analytics = {
  risk: {
    var_95_daily_pct: number;
    var_95_daily_usd: number;
    cvar_95_daily_pct: number;
    cvar_95_daily_usd: number;
    annual_volatility_pct: number;
    max_drawdown_pct: number;
    sharpe_ratio: number;
    sortino_ratio: number;
    /** Against `beta_benchmark`, the market most of the money is in. */
    beta: number | null;
    beta_benchmark: string;
    risk_free_pct: number;
    risk_free_name: string;
    days_used: number;
    /** Holdings with too little price history to measure. */
    left_out: string[];
    diversification_score: number;
  };
  weights: Record<string, number>;
  sector_allocation: Record<string, number>;
};

/** The plain name leads, with the finance term beside it so people learn it. */
function Metric({ label, term, value, explain }: { label: string; term: string; value: string; explain: string }) {
  return (
    <div className="flex flex-col gap-1 border-b border-line py-3">
      <dt className="flex items-baseline justify-between gap-4">
        <span className="flex flex-wrap items-baseline gap-x-2">
          <span className="text-body-sm text-fg">{label}</span>
          {' '}<span className="text-caption text-fg-3">{term}</span>
        </span>
        <span className="shrink-0 text-body font-medium tabular text-fg">{value}</span>
      </dt>
      <dd className="text-caption text-fg-3">{explain}</dd>
    </div>
  );
}

function Bars({ data, label }: { data: Record<string, number>; label: string }) {
  const rows = Object.entries(data).sort((a, b) => b[1] - a[1]);
  return (
    <ul aria-label={label} className="flex flex-col gap-2">
      {rows.map(([k, v]) => (
        <li key={k} className="grid grid-cols-[minmax(0,9rem)_1fr_3.5rem] items-center gap-3 text-body-sm">
          <span className="truncate text-fg-2">{k}</span>
          <span className="h-1.5 bg-white/[0.06]" aria-hidden="true"><span className="block h-full bg-fg-2" style={{ width: `${Math.max(1, v * 100)}%` }} /></span>
          <span className="text-right tabular">{formatShare(v * 100)}</span>
        </li>
      ))}
    </ul>
  );
}

export default function Risk() {
  const { book, loading: bookLoading, error: bookError, refresh } = usePortfolio();

  const { measured, noRate, body, key } = useMemo(
    () => (book ? riskRequest(book) : { measured: [], noRate: [], body: null, key: '' }), [book]);
  const currencies = new Set(measured.map((p) => p.currency));
  const ccy = book?.account.currency ?? 'USD';

  const report = usePostQuery<Analytics>(body ? '/api/portfolio-analytics' : null, body, apiPost, key);
  const { data, error, loading, reload } = report;

  if (!book && bookError) return <ErrorState error={bookError} title="Couldn't load your risk report" onRetry={() => void refresh()} />;
  if (bookLoading && !book) return <LoadingBlock lines={6} label="Loading portfolio" />;
  if (!measured.length) {
    return (
      <EmptyState title="Nothing to measure yet">
        {noRate.length
          ? `The exchange rate for ${formatList(noRate)} isn't available right now. Try again in a few minutes.`
          : 'Risk needs at least one open position with price history.'}
      </EmptyState>
    );
  }

  const r = data?.risk;
  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section aria-labelledby="risk-h" className="glass rounded-2xl p-5 md:p-6 flex flex-col gap-3">
          <h2 id="risk-h" className="flex items-center gap-3 text-micro uppercase text-fg"><span aria-hidden="true" className="ring-dot text-fg" />How much could this lose?</h2>
          <StaleNote state={report} />
          {loading && !data ? <LoadingBlock lines={8} label="Measuring risk" />
            : error && !data ? <ErrorState error={error} title="Couldn't measure risk" onRetry={reload} />
            : r && (
              <dl>
                <Metric label="A bad day" term="Value at risk, 1 day, 95%" value={`${formatMoney(r.var_95_daily_usd, ccy, 0)} · ${formatPct(r.var_95_daily_pct)}`}
                        explain={`On 19 of 20 days, the invested part of your portfolio lost less than this, based on the last ${r.days_used} trading days.`} />
                <Metric label="The worst days, on average" term="Expected shortfall, 95%" value={`${formatMoney(r.cvar_95_daily_usd, ccy, 0)} · ${formatPct(r.cvar_95_daily_pct)}`}
                        explain="The average loss on the worst 1 in 20 days." />
                <Metric label="Worst drop from a high" term="Maximum drawdown" value={formatPct(r.max_drawdown_pct)}
                        explain="The deepest fall from a peak over those days if you'd held today's mix." />
                <Metric label="How much it swings in a year" term="Volatility" value={formatShare(r.annual_volatility_pct)}
                        explain="The usual size of your portfolio's ups and downs. Higher means a bumpier ride." />
                <Metric label="Return for the risk taken" term="Sharpe and Sortino" value={`${formatNumber(r.sharpe_ratio, 2)} and ${formatNumber(r.sortino_ratio, 2)}`}
                        explain={`Measured above a safe rate of ${formatShare(r.risk_free_pct, 2)} (${r.risk_free_name}). Sortino counts only downside swings. Higher means more return for each unit of risk.`} />
                {r.beta !== null && (
                  <Metric label={`Moves with the ${r.beta_benchmark}`} term="Beta" value={formatNumber(r.beta, 2)}
                          explain={`How much the portfolio moves with the ${r.beta_benchmark}. 1 moves with it, and below 1 moves less.`} />
                )}
                <Metric label="How spread out it is" term="Diversification score" value={`${formatNumber(r.diversification_score, 0)} of 100`}
                        explain="Higher means money is spread across more holdings rather than piled into one." />
              </dl>
            )}
          <p className="text-caption text-fg-3">
            {book && book.positions.length - noRate.length > RISK_MAX && `Covers your ${RISK_MAX} largest holdings. `}
            {r && r.left_out.length > 0 && `Leaves out ${formatList(r.left_out)}, with too little price history to measure. `}
            {noRate.length > 0 && `Leaves out ${formatList(noRate)}, because the exchange rate isn't available right now. `}
            {currencies.size > 1 && 'Holdings are weighted in your base currency. Currency moves themselves aren’t modelled yet. '}
            Past behaviour, not a forecast.
          </p>
        </section>

        {data && (
          <section aria-labelledby="mix-h" className="glass rounded-2xl p-5 md:p-6 flex flex-col gap-6">
            <h2 id="mix-h" className="flex items-center gap-3 text-micro uppercase text-fg"><span aria-hidden="true" className="ring-dot text-fg" />Where the money sits</h2>
            <Bars data={data.weights} label="Weight by holding" />
            {Object.keys(data.sector_allocation).length > 1 && (
              <>
                <h3 className="text-body-sm font-medium text-fg-2">By sector</h3>
                <Bars data={data.sector_allocation} label="Weight by sector" />
              </>
            )}
          </section>
        )}
      </div>

      <HoldingsIntel positions={measured} />
    </div>
  );
}
