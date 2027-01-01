'use client';

import Link from 'next/link';
import { rowLink } from '@/components/portfolio/rowLink';
import { EmptyState, ErrorState, LoadingBlock, StaleNote } from '@/components/ui/States';
import { usePortfolio } from '@/context/PortfolioContext';
import { formatDateTime, formatMoney, formatNumber } from '@/lib/format';
import { useApi } from '@/lib/useApi';
import type { Fill } from '@/types/api';

const quantity = (f: Fill) => formatNumber(f.quantity, Number(f.quantity) % 1 ? 4 : 0);

export default function Activity() {
  const { account, loading: accountLoading, error: accountError, refresh } = usePortfolio();
  const state = useApi<{ fills: Fill[] }>(account ? `/api/accounts/${account.id}/fills?limit=200` : null);
  const { data, error, loading, reload } = state;

  if (!account && accountError) return <ErrorState error={accountError} title="Couldn't load your activity" onRetry={() => void refresh()} />;
  if (error && !data) return <ErrorState error={error} title="Couldn't load your activity" onRetry={reload} />;
  if (account ? loading && !data : accountLoading) return <LoadingBlock lines={6} label="Loading activity" />;
  if (!data?.fills.length) {
    return (
      <div className="flex flex-col gap-3">
        <StaleNote state={state} />
        <EmptyState title="No activity yet">Every paper fill appears here with its price, time and the stop you set.</EmptyState>
      </div>
    );
  }

  return (
    <section aria-label="Activity" className="glass flex flex-col gap-4 rounded-2xl p-5 md:p-6">
      <StaleNote state={state} />
      {/* Laptop: one table. */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[560px] text-table">
          <caption className="sr-only">Paper fills, newest first</caption>
          <thead>
            <tr className="border-b border-white/10 text-left text-caption text-fg-3">
              <th scope="col" className="py-2 font-normal">When</th>
              <th scope="col" className="py-2 font-normal">Symbol</th>
              <th scope="col" className="py-2 font-normal">Side</th>
              <th scope="col" className="py-2 text-right font-normal">Quantity</th>
              <th scope="col" className="py-2 text-right font-normal">Price</th>
              <th scope="col" className="py-2 text-right font-normal">Stop</th>
            </tr>
          </thead>
          <tbody>
            {data.fills.map((f) => (
              <tr key={f.id} className="border-b border-white/[0.07] last:border-0">
                <td className="py-3 text-fg-2">{formatDateTime(f.filled_at)}</td>
                <td className="py-3"><Link href={`/s/${encodeURIComponent(f.symbol)}`} className={`ticker hover:underline ${rowLink}`}>{f.symbol}</Link></td>
                <td className="py-3 capitalize">{f.side}</td>
                <td className="py-3 text-right tabular">{quantity(f)}</td>
                <td className="py-3 text-right tabular">{formatMoney(f.price, f.currency)}</td>
                <td className="py-3 text-right tabular text-fg-2">{f.stop_price ? formatMoney(f.stop_price, f.currency) : 'None'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Phone: one card per fill, same numbers. */}
      <ul className="flex flex-col divide-y divide-white/[0.07] md:hidden">
        {data.fills.map((f) => (
          <li key={f.id}>
            <Link href={`/s/${encodeURIComponent(f.symbol)}`} className="flex min-h-16 flex-col justify-center gap-0.5 py-3">
              <span className="flex flex-wrap items-baseline justify-between gap-x-4">
                <span className="ticker">{f.symbol}</span>
                <span className="tabular">
                  <span className="capitalize">{f.side}</span>
                  {' '}{quantity(f)} at {formatMoney(f.price, f.currency)}
                </span>
              </span>
              <span className="flex flex-wrap items-baseline justify-between gap-x-4 text-caption text-fg-3 tabular">
                <span>{formatDateTime(f.filled_at)}</span>
                <span>{f.stop_price ? `Stop ${formatMoney(f.stop_price, f.currency)}` : 'No stop'}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
