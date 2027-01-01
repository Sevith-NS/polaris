'use client';

import clsx from 'clsx';
import { useState } from 'react';
import { ButtonLink } from '@/components/ui/Button';
import { DUST } from '@/lib/learn/draw';
import { firstOf, GROUPS, lessonOf, LESSONS, nameBox, OPEN, TALL, WIDE, type State } from '@/lib/learn/lessons';
import { LessonStar, STATE_WORDS } from './LessonStar';

const left = (x: number) => `${(x / WIDE) * 100}%`;
const top = (y: number) => `${(y / TALL) * 100}%`;
/** No faint star behind a name. */
const covered = (x: number, y: number) => LESSONS.some((l) => { const b = nameBox(l); return x > b.left - 6 && x < b.right + 6 && y > b.top - 4 && y < b.bottom + 4; })
  || LESSONS.some((l) => Math.hypot(l.x - x, l.y - y) < 20)
  || GROUPS.some(({ at }) => x > at[0] - 10 && x < at[0] + 170 && Math.abs(y - at[1]) < 14);
const SKY = [0, 1, 2].map((size) => DUST.flatMap((d) => {
  const x = d.x * WIDE;
  const y = d.y * TALL;
  return d.size === size && !covered(x, y) ? [`M${x.toFixed(1)} ${y.toFixed(1)}h.01`] : [];
}).join(''));

/** The lessons as six constellations. Only the group you look at shows its names, and the glass card over the sky says what you do in the picked lesson. */
export function MapSky({ state, className }: { state: (id: string) => State; className?: string }) {
  const [picked, setPicked] = useState<string | null>(null);
  const chosen = lessonOf(picked ?? OPEN.find((id) => state(id) === 'next') ?? OPEN[0])!;
  const s = state(chosen.id);
  return (
    <div className={className}>
      <div aria-live="polite" className="glass mb-7 flex min-h-[6.5rem] items-center gap-10 rounded-xl px-7 py-5">
        <div className="w-[21rem] shrink-0">
          <p className="text-caption text-fg-2">{chosen.group}. {STATE_WORDS[s]}</p>
          <p className="mt-1 text-h4 font-medium">{chosen.title}</p>
        </div>
        <p className="min-w-0 flex-1 text-pretty text-body text-fg-2">{chosen.play}</p>
        {s !== 'later' && <ButtonLink href={`/learn/${chosen.id}`} className="shrink-0">{s === 'finished' ? 'Play it again' : s === 'locked' ? 'See what’s in it' : 'Start the lesson'}</ButtonLink>}
      </div>
      <div className="relative" style={{ aspectRatio: `${WIDE} / ${TALL}` }}>
        <svg viewBox={`0 0 ${WIDE} ${TALL}`} aria-hidden="true" className="sky-fade absolute inset-0 h-full w-full overflow-visible">
          {SKY.map((d, size) => <path key={size} d={d} fill="none" strokeLinecap="round" className="stroke-fg" strokeWidth={[1.2, 1.6, 2.1][size]} strokeOpacity={[0.28, 0.4, 0.55][size]} />)}
        </svg>
        <svg viewBox={`0 0 ${WIDE} ${TALL}`} aria-hidden="true" className="absolute inset-0 h-full w-full overflow-visible">
          {GROUPS.map((g) => (
            <path key={g.name} d={`M${g.lessons.map((l) => `${l.x} ${l.y}`).join('L')}`} fill="none" strokeWidth={1.25} className={clsx('transition-[stroke] duration-base', g.name === chosen.group ? 'stroke-white/60' : 'stroke-white/20')} />
          ))}
        </svg>

        {GROUPS.map((g) => {
          const here = g.name === chosen.group;
          const done = g.lessons.filter((l) => state(l.id) === 'finished').length;
          return (
            <section key={g.name} aria-label={g.name}>
              <h2 className="absolute -translate-y-1/2" style={{ left: left(g.at[0]), top: top(g.at[1]) }}>
                <button type="button" onClick={() => setPicked(firstOf(g, state))} className={clsx('-mx-2 flex min-h-11 items-center gap-2.5 whitespace-nowrap rounded-full px-2 text-body-sm font-normal underline-offset-4 hover:underline', here ? 'text-fg' : 'text-fg-3')}>
                  {g.name}{done > 0 && <span className="tabular text-caption text-fg-3">{done} of {g.lessons.length}</span>}
                </button>
              </h2>
              <ul>
                {g.lessons.map((l) => {
                  const its = state(l.id);
                  const on = l.id === chosen.id;
                  return (
                    <li key={l.id} className="absolute h-0 w-0" style={{ left: left(l.x), top: top(l.y) }}>
                      <button type="button" aria-pressed={on} onClick={() => setPicked(l.id)}
                              className={clsx('group absolute flex h-11 -translate-y-1/2 items-center whitespace-nowrap rounded-full hover:z-10 focus-visible:z-10', l.left ? '-right-[22px] flex-row-reverse' : '-left-[22px]', here && (l.left ? 'pl-2' : 'pr-2'))}>
                        <span className="relative grid h-11 w-11 shrink-0 place-items-center">
                          {on && its !== 'next' && <span aria-hidden="true" className="absolute h-8 w-8 rounded-full border border-white/60" />}
                          <LessonStar state={its} glow />
                        </span>
                        <span className={clsx('relative text-body-sm underline-offset-4 group-hover:underline', its === 'later' ? 'text-fg-3' : 'font-medium text-fg', here ? '' : 'sr-only')} style={{ top: l.nudge }}>
                          {l.title}<span className="sr-only">, {STATE_WORDS[its]}</span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>

    </div>
  );
}
