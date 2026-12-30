import Link from 'next/link';
import { Panel } from '@/components/PageHeader';
import { EmptyState, ErrorState, StaleNote } from '@/components/ui/States';
import { formatDay, formatMoney, formatNumber } from '@/lib/format';
import { isFirst, type ApiState } from '@/lib/useApi';
import type { MarketMoves } from '@/types/api';
import { asideLink, LoadingRows, rowList, TodayRow } from './TodayRow';

/** The five largest moves, up or down, among the large companies of one market. */
export function BiggestMoves({ moves }: { moves: ApiState<MarketMoves> }) {
  const { data, error, loading, reload } = moves;
  return (
    <Panel level={2} id="moves-h" title="Biggest moves" bodyClassName="flex flex-col gap-3"
           aside={<Link href={data?.market === 'us' ? '/markets?u=us_large' : '/markets/movers'} className={asideLink}>See more</Link>}>
      {isFirst(moves) ? <LoadingRows rows={5} label="Loading the biggest moves" />
        : error && !data ? <ErrorState error={error} title="Couldn’t load the biggest moves" onRetry={reload} retrying={loading} />
        : !data?.biggest.length ? <EmptyState title="No moves yet">Prices are still loading. The first ones show up here within a minute.</EmptyState>
        : (
          <ul className={rowList}>
            {data.biggest.map((m) => (
              <TodayRow key={m.symbol} href={`/s/${encodeURIComponent(m.symbol)}`} name={m.name} value={formatMoney(m.price, m.currency)} pct={m.change_pct} />
            ))}
          </ul>
        )}
      <StaleNote state={moves} />
      {data && data.biggest.length > 0 && (
        <p className="text-caption text-fg-3">
          {data.partial ? `${formatNumber(data.priced, 0)} of ${formatNumber(data.scanned, 0)} priced so far.` : `Among ${data.market === 'in' ? 'the NIFTY 500' : data.universe}.`}
          {data.as_of && ` Prices are delayed, from ${formatDay(data.as_of)}.`}
        </p>
      )}
    </Panel>
  );
}
