'use client';

import Link from 'next/link';
import { Panel } from '@/components/PageHeader';
import { ButtonLink } from '@/components/ui/Button';
import { EmptyState, ErrorState } from '@/components/ui/States';
import { PriceCell } from '@/components/watchlists/PriceCell';
import { QuotesNote } from '@/components/watchlists/QuotesNote';
import { isFirst } from '@/lib/useApi';
import { useCompanies } from '@/lib/useCompanies';
import { useQuotes } from '@/lib/useQuotes';
import { useWatchlists } from '@/lib/watchlist';
import { asideLink, LoadingRows, rowList, TodayRow } from './TodayRow';

const ROWS = 5;

/** The first symbols of the first watchlist. Adding and removing happens on Watchlists. */
export function WatchlistToday() {
  const lists = useWatchlists();
  const { data, error, loading, reload } = lists;
  const all = data?.watchlists[0]?.symbols ?? [];
  const symbols = all.slice(0, ROWS);
  const prices = useQuotes(symbols);
  const { companies } = useCompanies(symbols);

  return (
    <Panel level={2} id="watchlist-h" title="Your watchlist" bodyClassName="flex flex-col gap-3"
           aside={<Link href="/watchlists" className={asideLink}>{all.length > ROWS ? `See all ${all.length}` : 'Open Watchlists'}</Link>}>
      {isFirst(lists) ? <LoadingRows rows={ROWS} label="Loading your watchlist" />
        : error && !data ? <ErrorState error={error} title="Couldn’t load your watchlist" onRetry={reload} retrying={loading} />
        : !symbols.length ? (
          <EmptyState title="Your watchlist is empty" action={<ButtonLink href="/watchlists" variant="secondary">Add a symbol</ButtonLink>}>
            Add what you follow, and its price shows up here.
          </EmptyState>
        ) : (
          <>
            <QuotesNote prices={prices} list={lists} />
            <ul className={rowList}>
              {symbols.map((s) => {
                const quote = prices.quotes[s];
                return (
                  <TodayRow key={s} href={`/s/${encodeURIComponent(s)}`} name={companies[s]?.name ?? s}
                            value={<PriceCell q={quote} failed={Boolean(prices.error)} />}
                            pct={quote?.regularMarketPrice != null ? quote.regularMarketChangePercent ?? null : undefined} />
                );
              })}
            </ul>
          </>
        )}
    </Panel>
  );
}
