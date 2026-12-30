'use client';

import { Change } from '@/components/ui/Change';
import { ErrorState, StaleNote } from '@/components/ui/States';
import { usePortfolio } from '@/context/PortfolioContext';
import { useNow } from '@/lib/browser';
import { formatMoney, timeAgo } from '@/lib/format';
import { NewPaperOrder } from './NewPaperOrder';
import { PulseLoading } from './PulseLoading';
import { RealSummary } from './Real';
import { usePortfolioSelection } from './selection';

/** The selected book's header: real (synced, read-only) or paper. */
export function PortfolioPulse() {
  const { selection } = usePortfolioSelection();
  if (selection.mode === 'real') return <RealSummary key={selection.key} accounts={selection.accounts} label={selection.label} />;
  return <PaperPulse />;
}

/** Paper account value, return since start, cash and position count. */
function PaperPulse() {
  const { book, loading, error, updatedAt, refresh } = usePortfolio();
  useNow(); // so "2m ago" keeps counting
  if (loading && !book) return <PulseLoading />;
  if (!book) return error ? <ErrorState error={error} title="Couldn't load your portfolio" onRetry={() => void refresh()} /> : null;

  const ccy = book.account.currency;
  const invested = book.positions.reduce((sum, p) => sum + Number(p.market_value ?? p.cost_basis), 0);
  const equity = Number(book.cash) + invested;
  const start = Number(book.account.starting_cash);
  const totalReturn = start ? ((equity - start) / start) * 100 : 0;
  const unpriced = book.positions.some((p) => p.price_unavailable);
  const realized = Number(book.realized_pnl); // on everything sold, including positions now closed

  return (
    <section aria-label="Paper account" className="glass glass-paper rounded-2xl p-5 md:p-6">
      <span aria-hidden="true" className="absolute inset-x-6 top-0 h-0.5 rounded-full bg-paper" />
      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="text-caption text-fg-2">Simulated money, never added to real totals</p>
        <NewPaperOrder />
      </div>
    <dl className="flex flex-wrap items-end gap-x-10 gap-y-4">
      <div className="flex flex-col gap-1">
        <dt className="text-caption text-fg-2">Paper account value</dt>
        <dd className="text-silver text-figure tabular md:text-[56px] md:leading-[60px]">{formatMoney(equity, ccy)}</dd>
      </div>
      <div className="flex flex-col gap-1">
        <dt className="text-caption text-fg-2">Since you started</dt>
        <dd className="flex text-h4"><Change pct={totalReturn} amount={equity - start} currency={ccy} /></dd>
      </div>
      <div className="flex flex-col gap-1">
        <dt className="text-caption text-fg-2">Cash</dt>
        <dd className="text-h4 tabular">{formatMoney(book.cash, ccy)}</dd>
      </div>
      <div className="flex flex-col gap-1">
        <dt className="text-caption text-fg-2">Open positions</dt>
        <dd className="text-h4 tabular">{book.positions.length}</dd>
      </div>
    </dl>
      {unpriced && <p className="mt-4 text-caption text-warn">Some holdings have no live price right now, so they count at cost.</p>}
      {error
        ? <StaleNote className="mt-3" state={{ data: book, error, loading, updatedAt, reload: () => void refresh() }} />
        : updatedAt !== null && (
          <p className="mt-3 text-caption text-fg-3">
            {realized !== 0 && `Includes ${formatMoney(Math.abs(realized), ccy)} of realised ${realized > 0 ? 'profit' : 'loss'}. `}
            Updated {timeAgo(updatedAt)}.
          </p>
        )}
    </section>
  );
}
