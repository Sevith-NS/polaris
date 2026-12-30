'use client';

import Link from 'next/link';
import { Panel } from '@/components/PageHeader';
import { ErrorState, StaleNote } from '@/components/ui/States';
import { useNow } from '@/lib/browser';
import { formatMoney, formatNumber, timeAgo } from '@/lib/format';
import { indexTimes } from '@/lib/homeSky';
import { breadthSentence } from '@/lib/markets';
import { EXCHANGES, sessionWords } from '@/lib/sessions';
import { isFirst, useApi, type ApiState } from '@/lib/useApi';
import type { FxQuote, MarketPulse } from '@/types/api';
import { asideLink, LoadingRows, rowList, TodayRow } from './TodayRow';

type Pulses = Record<'in' | 'us', ApiState<MarketPulse>>;

const INDICES: { market: 'in' | 'us'; symbol: string; name: string }[] = [
  { market: 'in', symbol: '^NSEI', name: 'NIFTY 50' },
  { market: 'in', symbol: '^BSESN', name: 'SENSEX' },
  { market: 'in', symbol: '^NSEBANK', name: 'NIFTY BANK' },
  { market: 'us', symbol: '^GSPC', name: 'S&P 500' },
  { market: 'us', symbol: '^IXIC', name: 'NASDAQ' },
];

/** The day in both markets: five indices, then how wide the move is, who is open, and the rupee. */
export function MarketToday({ pulses }: { pulses: Pulses }) {
  const now = useNow();
  const fx = useApi<FxQuote>('/api/fx?pair=USDINR', { refreshMs: 60_000, markets: ['nse', 'nyse'] });
  const both = [pulses.in, pulses.us];
  const late = [...both, fx].find((s) => s.error && s.data);
  const updated = both.flatMap((p) => p.data?.computed_at ?? []).sort()[0];
  const traded = indexTimes(both.map((p) => p.data));
  const open = now ? [sessionWords(EXCHANGES[0], traded.in, now), sessionWords(EXCHANGES[1], traded.us, now)].filter((words) => words !== null) : [];

  return (
    <Panel level={2} id="market-h" title="The market" bodyClassName="flex flex-col gap-3" aside={<Link href="/markets" className={asideLink}>Open Markets</Link>}>
      {both.every(isFirst) ? <LoadingRows rows={INDICES.length} label="Loading the indices" />
        : both.every((p) => p.error && !p.data) ? <ErrorState error={pulses.in.error} title="Couldn’t load the indices" onRetry={() => both.forEach((p) => p.reload())} retrying={both.some((p) => p.loading)} /> : (
        <ul className={rowList}>
          {INDICES.map(({ market, symbol, name }) => {
            const row = pulses[market].data?.indices.find((r) => r.symbol === symbol);
            const href = `/s/${encodeURIComponent(symbol)}`;
            return row ? <TodayRow key={symbol} href={href} name={name} value={formatNumber(row.price, 2, market === 'in' ? 'INR' : 'USD')} pct={row.change_pct} />
              : <TodayRow key={symbol} href={href} name={name} value={pulses[market].loading ? 'Loading' : <span className="text-warn">Unavailable</span>} />;
          })}
        </ul>
      )}
      {late && <StaleNote state={late} />}
      <p className="text-caption text-fg-3">
        {both.flatMap((p) => (p.data && p.data.breadth.priced > 0 ? `${breadthSentence(p.data.breadth)} ` : []))}
        {open.length > 0 && `${open.join(' and ')}. `}
        {fx.data && `1 US dollar is ${formatMoney(fx.data.rate, 'INR')}${fx.data.stale ? ', from an older rate' : ''}. `}
        {updated && `Updated ${timeAgo(updated)}.`}
      </p>
    </Panel>
  );
}
