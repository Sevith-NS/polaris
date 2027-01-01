'use client';

import clsx from 'clsx';
import { useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { Popover } from '@/components/ui/Popover';
import { useHeight, useMediaQuery, useWidth } from '@/lib/browser';
import { direction } from '@/lib/format';
import { mostInWords, type MarketLine, type Star } from '@/lib/sky';
import { Counts, countsOf, roomFor } from './Counts';
import { Horizon, horizonAt } from './Horizon';
import { roughHeight, type Input, type Layout } from './layout';
import { Markets } from './Markets';
import { COLOUR, NamedStar } from './NamedStar';
import { Night, type Box } from './Night';
import { TO_NAME } from './seats';
import { useGlide } from './useGlide';
import { useSkyLayout } from './useSkyLayout';

/** The first pixels on the left of a wide page belong to the words beside the sky. */
const CORNER = 392;

/** Where no faint star may be: on the names, the counts, the markets, and whatever the page says over the sky or beside it. */
function takenBy(sky: Layout, { width, left, counts }: Input, above: number, home: boolean): Box[] {
  const middle = (left + width) / 2;
  return [
    ...sky.stars.filter((s) => s.y < 0).map((s) => {
      const x = s.root + s.lean;
      const y = sky.horizon + s.y;
      return { left: x - 3 * s.r, right: x + s.r + TO_NAME + s.room + 12, top: y - Math.max(24, 2.5 * s.r), bottom: y - s.shift + 26 };
    }),
    ...sky.small.map((s) => ({ left: s.x - 9, right: s.x + 9, top: sky.horizon + s.y - 9, bottom: sky.horizon + s.y + 9 })),
    { left: counts.side === 'left' ? left - 20 : width - counts.wide - 16, right: counts.side === 'left' ? left + counts.wide + 16 : width + 20, top: sky.horizon - counts.high[0] - 8, bottom: sky.horizon },
    { left: middle - 350, right: middle + 350, top: -above, bottom: -8 },
    ...(home ? [{ left: -400, right: left ? left - 24 : width + 40, top: -999, bottom: left ? 9999 : -above }] : [{ left: -400, right: Math.max(600, width * 0.62), top: -999, bottom: -above }]),
  ];
}

/**
 * The day as a night sky. Every star starts on the horizon. One that rose stands
 * above it, one that fell below it, and further away means it moved more. A bigger
 * star is a bigger holding. The two markets stand over them, because they aren't
 * companies, and one sentence names the two stars that moved furthest.
 */
export function Sky({ stars, markets, label, card, note, more, even = false, children }: {
  stars: Star[];
  markets: MarketLine[];
  /** What the list of stars is, for screen readers. */
  label: string;
  /** What opens when someone selects a star. */
  card: (star: Star) => ReactNode;
  /** On Home how to read the sky, and on the landing page where its numbers are from. */
  note: ReactNode;
  /** Said when some stars have no name. It gets how many. */
  more?: (unnamed: number) => ReactNode;
  /** All stars are one size, for when nothing is said about how large they are. */
  even?: boolean;
  /** Goes beside the stars where there's room, above them where there isn't. */
  children?: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const top = useRef<HTMLDivElement>(null);
  const anchor = useRef<HTMLButtonElement | null>(null);
  const cardId = useId();
  const width = useWidth(box); // 0 until it's known
  const above = useHeight(top);
  const phone = !useMediaQuery('(min-width: 768px)');
  const laptop = useMediaQuery('(min-width: 1024px)');
  const wide = useMediaQuery('(min-width: 1280px)');
  const still = useMediaQuery('(prefers-reduced-motion: reduce)');
  const [openId, setOpenId] = useState<string | null>(null);

  const home = Boolean(children);
  const beside = home && wide;
  const large = !home && laptop;
  const left = beside ? CORNER : 0;
  const counts = useMemo(() => countsOf(stars), [stars]);
  const input = useMemo<Input>(() => ({
    stars, width, left, even, phone, large: large && wide, tall: laptop ? 380 : 490, counts: roomFor(counts, large),
  }), [stars, width, left, even, phone, large, laptop, wide, counts]);
  const sky = useSkyLayout(input); // null until then
  const goals = useMemo(() => new Map(sky ? [...sky.stars, ...sky.small].map((s) => [s.id, s.y]) : []), [sky]);
  const { at, open: opened } = useGlide(goals, still);
  const shown = Math.max(0, opened * 4 - 3); // names come up when the stars are nearly in place, so they never touch
  const arc = useMemo(() => ({ from: left - 60, to: width + 60, y: sky?.horizon ?? 0, bend: phone ? 5 : 10 }), [left, width, phone, sky]);
  const taken = useMemo(() => (sky ? takenBy(sky, input, above, home) : []), [sky, input, above, home]);
  const most = mostInWords(stars, sky?.stars ?? []);
  const open = stars.find((s) => s.id === openId) ?? null;
  const rest = sky !== null && sky.small.length > 0 && <div className="[&_a]:flex [&_a]:w-fit [&_a]:xl:min-h-6">{more?.(sky.small.length)}</div>;

  return (
    // On a wide screen the words share the sky's left side. The two rows keep them apart however short the sky is.
    <div className={clsx('relative', home && 'xl:grid xl:grid-cols-1 xl:grid-rows-[auto_1fr]')}>
      {/* The landing has a photo of the night behind it, and its star trails would pass for some of these. */}
      {!home && <div aria-hidden="true" className="sky-night sky-night--landing" />}
      {home && <div className="mb-6 xl:relative xl:z-10 xl:col-start-1 xl:row-start-1 xl:w-[344px]">{children}</div>}
      {beside && rest && <div className="relative z-10 col-start-1 row-start-2 mb-10 mt-8 w-72 text-pretty text-body-sm text-fg-2">{rest}</div>}
      <div className={clsx('isolate', home && 'xl:col-start-1 xl:row-span-2 xl:row-start-1')}>
        <div ref={top} className={clsx(home && 'xl:ml-[392px]')}>
          <Markets markets={markets} beside={home}>
            {/* As tall as it gets from the start, so the stars don't move when it's known who moved most. */}
            <div className="flex flex-col items-center gap-2 text-balance text-center text-body-sm">
              <p className={clsx('min-h-5 text-fg', home ? 'md:min-h-6 md:text-body' : 'md:min-h-7 md:text-h4')}>
                {most.map(({ text, move }, i) => <span key={i} className={move && COLOUR[move]}>{text}</span>)}
              </p>
              {home && <p className="max-w-prose text-fg-2">{note}</p>}
            </div>
          </Markets>
        </div>
        <div ref={box} className="relative" style={{ height: sky?.height ?? roughHeight(input) }}>
          {sky && above > 0 && (
            <>
              <Night width={width} arc={arc} above={home ? above + 60 : 540} beside={home ? 40 : 320} taken={taken} />
              <svg width={width} height={sky.height} aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-visible"><Horizon arc={arc} /></svg>
              {sky.small.map((s) => (
                <span key={s.id} aria-hidden="true" className={clsx('absolute top-0 transition-[left] duration-slow', COLOUR[direction(s.move)])}
                      style={{ left: s.x, transform: `translateY(${horizonAt(s.x, arc) + (at.get(s.id) ?? 0)}px)` }}>
                  <span className="sky-glow absolute -left-2.5 -top-2.5 h-5 w-5" /><span className="sky-star absolute -left-[2.5px] -top-[2.5px] h-[5px] w-[5px]" />
                </span>
              ))}
              <Counts counts={counts} large={large} left={left} end={horizonAt(large ? left : width, arc)} height={sky.height} />
              <ul aria-label={label}>
                {sky.stars.map((s) => (
                  <NamedStar key={s.id} star={s} y={at.get(s.id) ?? 0} horizon={horizonAt(s.root, arc)} shown={shown} large={large && wide} open={openId === s.id} cardId={cardId}
                             onOpen={(button) => { anchor.current = button; setOpenId(openId === s.id ? null : s.id); }} />
                ))}
              </ul>
            </>
          )}
        </div>
        {(!home || (rest && !beside)) && <div className="mt-6 max-w-prose text-pretty text-body-sm text-fg-2">{!home && <p>{note}</p>}{rest}</div>}
      </div>
      <Popover id={cardId} open={open !== null} onClose={() => setOpenId(null)} anchorRef={anchor} placement="bottom"
               label={open ? open.name : label} className="max-w-[19rem] p-5">
        {open && card(open)}
      </Popover>
    </div>
  );
}
