'use client';

import clsx from 'clsx';
import { usePathname, useSearchParams } from 'next/navigation';
import type { ReactNode } from 'react';
import { Segmented } from '@/components/ui/Segmented';
import { LESSONS, OPEN, stateOf, type State } from '@/lib/learn/lessons';
import { useFinished } from '@/lib/learn/progress';
import { Headline } from '@/components/Headline';
import { LessonList } from './LessonList';
import { LessonStar, STATE_WORDS } from './LessonStar';
import { MapSky } from './MapSky';

/** Every lesson, as a sky on a laptop and as a list on anything smaller. `mine` are the ones this person can play. */
export function LearnMap({ mine, children }: { mine: string[]; children?: ReactNode }) {
  const finished = useFinished();
  const pathname = usePathname();
  const view = useSearchParams().get('view') === 'list' ? 'list' : 'map';
  // The lessons are already here, so the server isn't asked again.
  const show = (next: 'map' | 'list') => window.history.replaceState(null, '', next === 'list' ? `${pathname}?view=list` : pathname);
  const state = (id: string) => stateOf(id, finished, mine);
  const onMap = view === 'map';
  const open = mine.length < OPEN.length ? `${mine.length} are open to everyone, and ${OPEN.length - mine.length} more have a sneak peek.` : `${OPEN.length} are open now.`;

  return (
    <div className="relative isolate">
      <div aria-hidden="true" className="sky-night" />
      <Headline over="Learn">Learn how institutions invest, one small game at a time.</Headline>
      <div className="mb-6 mt-4 flex min-h-11 flex-wrap items-center justify-between gap-4">
        <p className="text-body-sm text-fg-2">{LESSONS.length} lessons, about 5 minutes each. {open}</p>
        <Segmented className="max-xl:hidden" label="Show the lessons as" value={view} onChange={show} options={[{ id: 'map', label: 'Map' }, { id: 'list', label: 'List' }]} />
      </div>
      {onMap && <MapSky state={state} className="max-xl:hidden" />}
      <LessonList state={state} className={onMap ? 'xl:hidden' : undefined} />
      {onMap && <MapKey kinds={mine.length < OPEN.length ? ['finished', 'next', 'open', 'locked', 'later'] : ['finished', 'next', 'open', 'later']} />}
      {children}
    </div>
  );
}

/** What the kinds of star mean. */
function MapKey({ kinds }: { kinds: State[] }) {
  return (
    <ul className="mt-6 flex flex-wrap items-center gap-x-7 gap-y-2 text-caption text-fg-2 max-xl:hidden">
      {kinds.map((s) => (
        <li key={s} className="flex items-center gap-2.5">
          <span className="grid h-6 w-6 place-items-center"><LessonStar state={s} scale={s === 'next' ? 0.55 : 0.75} /></span>{s === 'next' ? 'Your next lesson' : STATE_WORDS[s]}
        </li>
      ))}
      <li className={clsx('text-fg-3')}>A line joins the lessons of a group.</li>
    </ul>
  );
}
