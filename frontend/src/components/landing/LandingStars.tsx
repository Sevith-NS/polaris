'use client';

import clsx from 'clsx';
import { useMemo } from 'react';
import { Sky } from '@/components/home/sky/Sky';
import { Change } from '@/components/ui/Change';
import { formatMoney } from '@/lib/format';
import { sectorsOf, type MarketLine, type Star } from '@/lib/sky';
import type { LandingCompany } from './LiveMarkets';

/** Large companies as stars, the way Home shows holdings, in the order they come. */
export function LandingStars({ companies, lines, source, updated }: {
  /** `time` is when its price is from, in words. */
  companies: (LandingCompany & { time: string })[]; lines: MarketLine[]; source: string; updated: string;
}) {
  const stars = useMemo<Star[]>(() => companies.map((c, i) => ({
    id: c.symbol, symbol: c.symbol, name: c.name, sector: c.sector, industry: c.industry, market: c.market,
    value: 1, move: c.change_pct, gain: null, rank: companies.length - i,
  })), [companies]);

  return (
    <Sky stars={stars} markets={lines} even label={`${companies.length} large companies`}
         card={(star) => {
           const { price, currency, stale, time } = companies.find((c) => c.symbol === star.id)!;
           return (
             <div className="flex flex-col gap-3">
               <div>
                 <p className="text-h4 font-medium">{star.name}</p>
                 <p className="text-caption text-fg-2">{[sectorsOf([star])[0].label, star.market === 'in' ? 'India' : 'United States'].filter(Boolean).join(', ')}</p>
               </div>
               <dl className="flex flex-col divide-y divide-white/[0.07] text-body-sm">
                 <div className="flex items-center justify-between gap-6 py-1.5"><dt className="text-fg-2">Last price</dt><dd className={clsx('tabular', stale && 'text-warn')}>{formatMoney(price, currency)}</dd></div>
                 <div className="flex items-center justify-between gap-6 py-1.5"><dt className="text-fg-2">Day’s move</dt><dd><Change pct={star.move} /></dd></div>
               </dl>
               <p className={clsx('text-caption', stale ? 'text-warn' : 'text-fg-3')}>{source} · {time}</p>
             </div>
           );
         }}
         note={companies.some((c) => c.stale)
           ? <span className="text-warn">Some prices couldn’t be refreshed. The latest is from {source}, {updated}.</span>
           : <>{companies.length} large companies, each on the last day its market was open. Delayed prices from {source}, {updated}.</>} />
  );
}
