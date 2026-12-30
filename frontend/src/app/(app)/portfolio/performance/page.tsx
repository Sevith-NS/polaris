'use client';

import { useState } from 'react';
import { PerformanceChart } from '@/components/portfolio/PerformanceChart';
import { usePortfolioSelection } from '@/components/portfolio/selection';
import { Change } from '@/components/ui/Change';
import { Segmented } from '@/components/ui/Segmented';
import { EmptyState, ErrorState, LoadingBlock, StaleNote } from '@/components/ui/States';
import { usePortfolio } from '@/context/PortfolioContext';
import { useMediaQuery } from '@/lib/browser';
import { formatDay } from '@/lib/format';
import { useApi } from '@/lib/useApi';
import type { Account, Performance, PerformancePeriod } from '@/types/api';

const PERIODS: { id: PerformancePeriod; label: string }[] = [
  { id: '1m', label: '1M' }, { id: '3m', label: '3M' }, { id: '6m', label: '6M' },
  { id: '1y', label: '1Y' }, { id: 'ytd', label: 'YTD' }, { id: 'all', label: 'All' },
];

const MEASURES = {
  twr: { label: 'Time-weighted', explain: 'How the investments did, ignoring when money went in or out. Use it to compare with the benchmark.' },
  xirr: { label: 'Money-weighted', explain: 'Your annualised return on the money you actually put in, so the timing of deposits counts.' },
} as const;
type Measure = keyof typeof MEASURES;

function AccountPerformance({ account }: { account: Account }) {
  const [period, setPeriod] = useState<PerformancePeriod>('6m');
  const [measure, setMeasure] = useState<Measure>('twr');
  const height = useMediaQuery('(max-width: 767px)') ? 260 : 360;
  const state = useApi<Performance>(`/api/accounts/${account.id}/performance?period=${period}`);
  const { data, error, reload } = state;
  const fresh = data?.period === period ? data : undefined;
  const value = fresh ? (measure === 'twr' ? fresh.twr_pct : fresh.xirr_pct) : null;
  const bench = fresh?.benchmark;

  return (
    <section aria-labelledby="perf-h" className="glass flex flex-col gap-5 rounded-2xl p-5 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="perf-h" className="text-h4">Performance</h2>
        <Segmented label="Period" options={PERIODS} value={period} onChange={setPeriod} />
      </div>

      <StaleNote state={state} />
      {error && !data ? <ErrorState error={error} title="Couldn't load performance" onRetry={reload} />
        : !fresh ? <LoadingBlock lines={4} label="Loading performance" />
        : fresh.series.length < 2 ? (
          <EmptyState title="Not enough history yet">
            Performance starts once the account has a few days of history.
          </EmptyState>
        ) : (
          <>
            <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
              <div className="flex flex-col gap-1.5">
                <Segmented label="Measure" options={(Object.keys(MEASURES) as Measure[]).map((id) => ({ id, label: MEASURES[id].label }))}
                           value={measure} onChange={setMeasure} />
                {value !== null ? <span className="mt-2"><Change pct={value} className="text-figure" /></span>
                  : <p className="text-body text-fg-2">{measure === 'xirr' ? fresh.xirr_note ?? 'Unavailable' : 'Unavailable'}</p>}
                <p className="max-w-prose text-body-sm text-fg-2">{MEASURES[measure].explain}</p>
              </div>
              <div className="flex flex-col gap-1 md:text-right">
                <dl className="flex flex-col gap-1 text-body-sm">
                  <div className="flex gap-2 md:justify-end">
                    <dt className="text-fg-2">{bench ? bench.name : 'Benchmark'}</dt>
                    <dd>{bench?.return_pct != null ? <Change pct={bench.return_pct} /> : <span className="text-fg-3">Unavailable</span>}</dd>
                  </div>
                  {fresh.twr_pct != null && bench?.return_pct != null && (
                    <div className="flex gap-2 md:justify-end">
                      <dt className="text-fg-2">Against {bench.name}{measure === 'xirr' && ', time-weighted'}</dt>
                      <dd><Change pct={fresh.twr_pct - bench.return_pct} /> <span className="text-fg-2">points</span></dd>
                    </div>
                  )}
                </dl>
                {fresh.start && fresh.end && <p className="text-caption text-fg-3 tabular">{formatDay(fresh.start)} to {formatDay(fresh.end)}</p>}
              </div>
            </div>

            <figure className="flex flex-col gap-2">
              <PerformanceChart portfolio={fresh.series} benchmark={bench?.series} height={height} />
              <figcaption className="flex flex-wrap gap-x-5 gap-y-1 text-caption text-fg-2">
                <span className="flex items-center gap-2">
                  <span aria-hidden="true" className="h-0.5 w-5 bg-paper" />
                  {account.name}, growth of 100
                </span>
                {bench && (
                  <span className="flex items-center gap-2">
                    <span aria-hidden="true" className="w-5 border-t border-dashed border-fg-3" />
                    {bench.name}
                  </span>
                )}
              </figcaption>
            </figure>
          </>
        )}

      {fresh && <p className="text-caption text-fg-3">{fresh.method}</p>}
    </section>
  );
}

/** Paper only: PaperOnlyGuard answers for real accounts, which have no history. */
export default function PerformancePage() {
  const { loading, error, refresh } = usePortfolio();
  const { selection } = usePortfolioSelection();

  if (selection.mode === 'paper') return <AccountPerformance key={selection.account.id} account={selection.account} />;
  if (error) return <ErrorState error={error} title="Couldn't load your performance" onRetry={() => void refresh()} />;
  if (loading) return <LoadingBlock lines={4} label="Loading accounts" />;
  return <EmptyState title="No paper portfolio yet">Performance is measured on a paper portfolio.</EmptyState>;
}
