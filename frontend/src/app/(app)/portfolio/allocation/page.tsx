'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import { Panel } from '@/components/PageHeader';
import { usePortfolioSelection } from '@/components/portfolio/selection';
import { useRealHoldings } from '@/components/portfolio/useRealHoldings';
import { Allocation as Split } from '@/components/ui/Allocation';
import { ButtonLink } from '@/components/ui/Button';
import { Segmented } from '@/components/ui/Segmented';
import { EmptyState, ErrorState, LoadingBlock } from '@/components/ui/States';
import { usePortfolio } from '@/context/PortfolioContext';
import { NOT_KNOWN, paperParts, realParts, split, type Part, type SplitBy } from '@/lib/allocation';
import { formatList } from '@/lib/format';
import { readStatus, realTotals } from '@/lib/real';
import { useCompanies } from '@/lib/useCompanies';
import type { Account } from '@/types/api';

const WAYS: { id: SplitBy; label: string; words: string }[] = [
  { id: 'sector', label: 'Sector', words: 'sector' },
  { id: 'class', label: 'Asset class', words: 'asset class' },
  { id: 'currency', label: 'Currency', words: 'currency' },
  { id: 'account', label: 'Account', words: 'account' },
];

export default function Allocation() {
  const { selection } = usePortfolioSelection();
  return selection.mode === 'real' ? <Real key={selection.key} accounts={selection.accounts} /> : <Paper />;
}

function Real({ accounts }: { accounts: Account[] }) {
  const { reads, loading, reload } = useRealHoldings(accounts);
  const parts = realParts(reads);
  if (parts.length) return <Parts parts={parts} currency={realTotals(reads).base} accounts={accounts.length} />;
  if (loading) return <LoadingBlock lines={8} label="Loading holdings" />;
  if (reads.some((r) => r.data)) return <EmptyState title="No holdings">Your broker shows no holdings here right now.</EmptyState>;
  // Nothing could be read. The card above names each account and offers the way back.
  const failed = reads.find((r) => readStatus(r) === 'error');
  return failed ? <ErrorState error={failed.error} title="Couldn’t load your holdings" onRetry={reload} />
    : <EmptyState title="Reconnect to see how your money is split">Your broker session has ended. Once you reconnect, this page fills in again.</EmptyState>;
}

function Paper() {
  const { book, loading, error, refresh } = usePortfolio();
  if (loading && !book) return <LoadingBlock lines={8} label="Loading holdings" />;
  if (!book) return error ? <ErrorState error={error} title="Couldn’t load your holdings" onRetry={() => void refresh()} /> : null;
  if (!book.positions.length) {
    return (
      <EmptyState title="It’s all cash so far" action={<ButtonLink href="/markets" variant="secondary">Find a symbol</ButtonLink>}>
        Once you place a paper order, this page shows how your money is split by sector, asset class, and currency.
      </EmptyState>
    );
  }
  return <Parts parts={paperParts(book)} currency={book.account.currency} accounts={1} />;
}

/** The split itself. The way it's cut is in the address, so a link opens the same view. */
function Parts({ parts, currency, accounts }: { parts: Part[]; currency: string; accounts: number }) {
  const pathname = usePathname();
  const search = useSearchParams();
  const ways = WAYS.filter((w) => w.id !== 'account' || accounts > 1);
  const way = ways.find((w) => w.id === search.get('by')) ?? ways[0];
  const setWay = (id: SplitBy) => {
    const next = new URLSearchParams(search);
    next.set('by', id);
    window.history.replaceState(null, '', `${pathname}?${next}`); // the holdings are already here, so the server isn't asked again
  };

  const known = useCompanies([...new Set(parts.flatMap((p) => p.symbol ?? []))]);
  const needsNames = way.id === 'sector' || way.id === 'class';
  const { slices, unknown, leftOut } = split(parts, way.id, known.companies);

  return (
    <Panel title="How your money is split" level={2} id="allocation-h">
      <div className="flex flex-col gap-6">
        <Segmented label="Split by" options={ways} value={way.id} onChange={setWay} />
        {needsNames && !known.data ? (
          known.error ? <ErrorState error={known.error} title="Couldn’t look up your companies" onRetry={known.reload} />
            : <LoadingBlock lines={8} label="Looking up your companies" />
        ) : (
          <>
            {slices.length > 0 && (
              <Split currency={currency} unknown={NOT_KNOWN} caption={`Your money by ${way.words}, largest part first`}
                     parts={slices.map((s) => ({ ...s, note: s.count ? `${s.count} ${s.count === 1 ? 'holding' : 'holdings'}` : undefined }))} />
            )}
            <p className="text-caption text-fg-3">
              {unknown.length > 0 && `Not known is ${formatList(unknown)}, because we found no ${way.words} for ${unknown.length === 1 ? 'it' : 'them'}. `}
              {leftOut.length > 0 && `Leaves out ${formatList(leftOut)}, with no price or exchange rate right now. `}
              Values are in {currency}.{way.id === 'sector' && ' Sectors are the ones Yahoo Finance uses.'}
            </p>
          </>
        )}
      </div>
    </Panel>
  );
}
