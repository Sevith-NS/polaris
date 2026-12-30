import clsx from 'clsx';
import { useId } from 'react';
import { Change } from '@/components/ui/Change';
import { direction } from '@/lib/format';
import { TO_SECTOR, type Named } from './layout';
import { TO_NAME } from './seats';

export const COLOUR = { up: 'text-up', down: 'text-down', flat: 'text-fg' };

const SOFT = 9; // how soon a trail is back after a name

/** How bright a trail is, from the horizon (0) to its star (1). `glow` is the share of its bright end. */
function lightAt(at: number, glow: number): number {
  const near = (at - 1 + glow) / glow;
  if (near < 0) return 0.17 + (0.04 * at) / (1 - glow);
  return near < 0.6 ? 0.21 + 0.417 * near : 0.46 + 1.225 * (near - 0.6);
}

/**
 * The way a star took from the horizon. Faint at first and bright right behind the
 * star, like the trails in a long exposure. It goes behind the names in its way.
 */
function Trail({ y, lean, way, gaps }: { y: number; lean: number; way: number; gaps: Named['gaps'] }) {
  const id = useId();
  const long = Math.abs(y);
  if (long < 5) return null;
  const glow = Math.min(0.8, 60 / long); // the bright end is as long on every trail
  const clear = (at: number) => Math.min(1, ...gaps.map(([from, to]) => Math.max(0, from - at * long, at * long - to) / SOFT));
  const stops = [0, 1 - glow, 1 - glow * 0.4, 1, ...gaps.flatMap(([from, to]) => [from - SOFT, from, to, to + SOFT].map((away) => away / long))]
    .filter((at) => at >= 0 && at <= 1).sort((a, b) => a - b);
  return (
    <svg aria-hidden="true" width="1" height="1" className="absolute left-0 top-0 overflow-visible opacity-[0.85] transition-opacity duration-fast group-focus-within:opacity-100 group-hover:opacity-100">
      <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={0} x2={0} y1={0} y2={y}>
        {stops.map((at, i) => <stop key={i} offset={at} stopColor="currentColor" stopOpacity={lightAt(at, glow) * clear(at)} />)}
      </linearGradient>
      <path d={`M0 0Q0 ${y / 2} ${lean * Math.min(1, long / way) ** 2} ${y}`} fill="none" stroke={`url(#${id})`} strokeWidth={1.2} strokeLinecap="round" />
    </svg>
  );
}

/** A star with its trail, its name, and its move. */
export function NamedStar({ star, y, horizon, shown, large, open, cardId, onOpen }: {
  star: Named;
  /** Where it is right now, from the horizon. */
  y: number;
  /** Where the horizon runs, where its trail begins. */
  horizon: number;
  /** How far the names have come up, from 0 to 1. */
  shown: number;
  large: boolean;
  open: boolean; cardId: string; onOpen: (button: HTMLButtonElement) => void;
}) {
  const { name, move, r, lean, gaps, shift, room, sector, tight } = star;
  const share = star.y ? y / star.y : 1;
  // The target is around the name, which stays on its side of the horizon. Only a star right at the horizon isn't level with it.
  const level = { transform: `translateY(${-shift}px)` };
  const words = (
    <span className={clsx('flex flex-col items-start whitespace-nowrap', large ? 'leading-[20px]' : 'leading-[18px]')} style={{ opacity: shown, maxWidth: room }}>
      <span className={clsx('max-w-full truncate font-medium text-fg underline-offset-2 group-hover:underline', large && 'text-body leading-[20px]')}>{name}</span>
      <span className="flex max-w-full items-baseline" style={{ gap: TO_SECTOR }}>
        <Change pct={move} className="!gap-[4px]" />
        {sector && <span className="truncate text-caption text-fg-2"><span className="sr-only">, </span>{sector}</span>}
      </span>
    </span>
  );
  return (
    <li className={clsx('group absolute top-0 h-0 w-0 text-body-sm transition-[left] duration-slow', COLOUR[direction(move)])}
        style={{ left: star.root, transform: `translateY(${horizon}px)` }}>
      {star.y !== 0 && <Trail y={y} lean={lean} way={Math.abs(star.y)} gaps={gaps} />}
      <div className="absolute left-0 top-0" style={{ transform: `translate(${lean * share * share}px, ${y}px)` }}>
        <button type="button" aria-haspopup="dialog" aria-expanded={open} aria-controls={open ? cardId : undefined} onClick={(e) => onOpen(e.currentTarget)}
                className={clsx('absolute flex -translate-y-1/2 items-center rounded-lg pr-[8px] text-left', tight ? 'h-[40px]' : 'h-[44px]')} style={{ left: -r, top: shift, gap: TO_NAME }}>
          <span aria-hidden="true" className="relative shrink-0" style={{ width: r * 2, height: r * 2, ...level }}>
            <span className="sky-glow absolute" style={{ inset: -3 * r, opacity: 0.22 }} />
            <span className="sky-glow absolute" style={{ inset: -0.7 * r, opacity: 0.9 }} />
            <span className="sky-star absolute transition-transform duration-fast group-hover:scale-125" style={{ inset: 0.34 * r }} />
          </span>
          {words}
        </button>
      </div>
    </li>
  );
}
