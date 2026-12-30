'use client';

import clsx from 'clsx';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { Button, buttonClass } from '@/components/ui/Button';
import { lessonAfter, lessonOf, OPEN } from '@/lib/learn/lessons';
import { finish, useFinished } from '@/lib/learn/progress';
import { LessonStar } from './LessonStar';

/** The end of a lesson. Finishing it lights its star, here and on the map. */
export function Finish({ id, mine }: { id: string; mine: string[] }) {
  const finished = useFinished();
  const done = finished.has(id);
  const next = lessonOf(lessonAfter(id, finished, mine) ?? '');
  const link = useRef<HTMLAnchorElement>(null);
  const [pressed, setPressed] = useState(false);
  // The button is gone once it's pressed, so the keyboard moves on to what took its place.
  useEffect(() => { if (pressed && done) link.current?.focus({ preventScroll: true }); }, [pressed, done]);

  return (
    <section aria-label="Finish the lesson" className="grid grid-cols-[3rem_minmax(0,1fr)] items-center gap-x-4 gap-y-4 border-y border-white/10 py-5 sm:grid-cols-[3rem_minmax(0,1fr)_auto]">
      <span aria-hidden="true" className="relative grid h-12 place-items-center">
        <span className={clsx('col-start-1 row-start-1 motion-safe:transition-opacity motion-safe:duration-base', done && 'opacity-0')}><LessonStar state="open" /></span>
        <span className={clsx('col-start-1 row-start-1 motion-safe:transition-opacity motion-safe:duration-base', !done && 'opacity-0')}><LessonStar state="finished" glow /></span>
      </span>
      <div aria-live="polite">
        <p className="text-body font-medium">{done ? 'This star is lit' : 'Done with this one?'}</p>
        <p className="mt-1 text-body-sm text-fg-2">
          {!done ? 'Finish the lesson, and its star lights up on your map.'
            : `You’ve finished ${finished.size === 1 ? '1 lesson' : `${OPEN.filter((o) => finished.has(o)).length} of ${OPEN.length} lessons`}.${next ? ` Next is “${next.title}”.` : mine.length < OPEN.length ? ' The others aren’t open yet.' : ' More are on their way.'}`}
        </p>
      </div>
      {done ? (
        <Link ref={link} href={next ? `/learn/${next.id}` : '/learn'} className={buttonClass('primary', 'md', 'justify-self-start max-sm:col-start-2')}>{next ? 'Start the next lesson' : 'Back to the map'}</Link>
      ) : (
        <Button variant="secondary" className="justify-self-start max-sm:col-start-2" onClick={() => { finish(id); setPressed(true); }}>Finish the lesson</Button>
      )}
    </section>
  );
}
