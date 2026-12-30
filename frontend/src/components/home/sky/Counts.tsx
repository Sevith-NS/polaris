import clsx from 'clsx';
import { direction } from '@/lib/format';
import type { Star } from '@/lib/sky';
import { textWidth, type Input } from './layout';
import { COLOUR } from './NamedStar';

export type Count = { way: 'up' | 'down'; some: boolean; text: string; where: string | null };
const COUNTRIES: Record<string, string> = { in: 'all in India', us: 'all in the US' };

/** How many rose and how many fell. When all of them are from one of the two countries, that is the news of the day. */
export function countsOf(stars: Star[]): Count[] {
  const moved = stars.filter((s) => s.move !== null);
  const both = new Set(moved.map((s) => s.market)).size > 1;
  return (['up', 'down'] as const).map((way) => {
    const own = moved.filter((s) => direction(s.move) === way);
    const same = both && own.length > 1 && own.every((s) => s.market === own[0].market);
    return { way, some: own.length > 0, text: `${own.length || 'None'} ${way === 'up' ? 'rose' : 'fell'}`, where: (same && COUNTRIES[own[0].market ?? '']) || null };
  });
}

/** The room they need, at one end of the horizon. */
export const roomFor = (counts: Count[], large: boolean): Input['counts'] => ({
  side: large ? 'left' : 'right',
  wide: Math.ceil(Math.max(...counts.flatMap((c) => [textWidth(c.text, large ? 32 : 20), c.where ? textWidth(c.where) : 0]))),
  high: counts.map((c) => (large ? 46 : 36) + (c.where ? 20 : 0)) as [number, number],
});

/** Says on both sides of the horizon what that side is. `end` is where the horizon runs there, from the top. */
export function Counts({ counts, large, left, end, height }: { counts: Count[]; large: boolean; left: number; end: number; height: number }) {
  return counts.map(({ way, some, text, where }) => (
    <div key={way} className={clsx('absolute whitespace-nowrap', !large && 'text-right')}
         style={{ ...(large ? { left } : { right: 0 }), ...(way === 'down' ? { top: end + 7 } : { bottom: height - end + 5 }) }}>
      <p className={clsx(large ? 'text-h2' : 'text-h4', 'font-normal', some ? COLOUR[way] : 'text-fg-2')}>{text}</p>
      {where && <p className="text-body-sm text-fg-2">{where}</p>}
    </div>
  ));
}
