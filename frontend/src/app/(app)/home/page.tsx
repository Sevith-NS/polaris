'use client';

import { BiggestMoves } from '@/components/home/BiggestMoves';
import { MarketToday } from '@/components/home/MarketToday';
import { HomeSky } from '@/components/home/sky/HomeSky';
import { useHomeSky } from '@/components/home/sky/useHomeSky';
import { WatchlistToday } from '@/components/home/WatchlistToday';
import { useApi } from '@/lib/useApi';
import type { MarketPulse } from '@/types/api';

/** The day at a glance (docs/DESIGN.md §9.1): your stars first, then the market, your watchlist, and the biggest moves. */
export default function Home() {
  // One poll per market: the two markets over the stars and the market panel read the same answer.
  const pulses = {
    in: useApi<MarketPulse>('/api/markets/pulse?market=in', { refreshMs: 60_000, markets: ['nse'] }),
    us: useApi<MarketPulse>('/api/markets/pulse?market=us', { refreshMs: 60_000, markets: ['nyse'] }),
  };
  const sky = useHomeSky(pulses);
  return (
    <>
      <HomeSky sky={sky} />
      <div className="mt-10 grid grid-cols-1 gap-4 lg:grid-cols-2 lg:[&>:last-child]:col-span-2 xl:grid-cols-3 xl:[&>:last-child]:col-span-1">
        <MarketToday pulses={pulses} />
        <WatchlistToday />
        <BiggestMoves moves={sky.moves} />
      </div>
    </>
  );
}
