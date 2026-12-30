import clsx from 'clsx';
import type { ReactNode } from 'react';
import { Change } from '@/components/ui/Change';
import { poleStar, type MarketLine } from '@/lib/sky';

/** What people call them. The index is only what measures them. */
const MARKET: Record<string, string> = { in: 'Indian market', us: 'US market' };

/**
 * The markets, above everything else and white, because they aren't companies.
 * `children` is the one sentence between them and the stars. Sizes are in pixels,
 * as in the whole sky, because its words don't grow with the browser's text.
 */
export function Markets({ markets, beside, children }: {
  markets: MarketLine[];
  /** Whether the sky shares a wide page with something else, so there's less room for its markets. */
  beside: boolean;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-5 pb-8 pt-4 md:pb-10 md:pt-0">
      {/* As tall as it gets from the start, so nothing moves down when an index arrives after the stars. */}
      <div className={clsx('flex min-h-[60px] w-full justify-center md:min-h-[72px] md:flex-wrap md:gap-x-[clamp(24px,8%,96px)]', beside && 'xl:gap-x-[24px] 2xl:gap-x-[56px]')}>
        {markets.map((m) => (
          <div key={m.id} className={clsx('flex items-center gap-[12px] md:gap-[16px]', markets.length > 1 && 'flex-1 md:flex-none')}>
            <span className="relative grid h-[56px] w-[36px] shrink-0 place-items-center md:h-[72px] md:w-[48px]">
              <span className="sky-light absolute left-1/2 top-[52%] h-[128px] w-[128px] -translate-x-1/2 -translate-y-1/2" />
              <svg aria-hidden="true" viewBox="4 0 40 60" className="relative h-full w-full fill-fg"><path d={poleStar(24, 31, 23)} /></svg>
            </span>
            <p className="flex flex-col whitespace-nowrap">
              <span className={clsx('flex flex-col gap-x-[12px] md:flex-row md:items-center md:text-h4', beside && 'xl:text-body 2xl:text-h4')}>
                <span className="font-medium">{MARKET[m.id] ?? m.name}</span><Change pct={m.move} />
              </span>
              {MARKET[m.id] && <span className="text-caption text-fg-3 md:text-body-sm">{m.name}</span>}
            </p>
          </div>
        ))}
      </div>
      {children}
    </div>
  );
}
