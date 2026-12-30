import clsx from 'clsx';
import { Lock } from '@/components/ui/icons';
import type { State } from '@/lib/learn/lessons';

/** What a lesson's star says, in words. */
export const STATE_WORDS: Record<State, string> = { finished: 'Finished', next: 'Next, 5 minutes', open: 'Open now', locked: 'Sneak peek', later: 'Coming later' };

const SIZE: Record<State, number> = { finished: 17, next: 22, open: 11, locked: 16, later: 6 };

/** A lesson as a star: bright when it's finished, the pole star when it's next, a ring when it's open, a lock when it's a sneak peek, a speck when it's still to come. */
export function LessonStar({ state, scale = 1, glow = false }: { state: State; scale?: number; glow?: boolean }) {
  const size = SIZE[state] * scale;
  return (
    <span aria-hidden="true" className="relative grid shrink-0 place-items-center">
      {glow && (state === 'finished' || state === 'next') && <span className="sky-glow absolute text-fg" style={{ width: size * 5, height: size * 5 }} />}
      {state === 'next' ? (
        <svg width={size * 2} height={size * 2} viewBox="-22 -22 44 44" className="relative overflow-visible">
          <path d="M0 -22L2.4 -2.4L16 0L2.4 2.4L0 22L-2.4 2.4L-16 0L-2.4 -2.4Z" className="fill-fg" /><circle r={5.5} className="fill-fg" />
        </svg>
      ) : state === 'locked' ? <Lock size={size} className="relative text-fg-2" /> : (
        <span className={clsx('relative rounded-full', state === 'finished' && 'sky-star text-fg', state === 'open' && 'border-[1.5px] border-white/90', state === 'later' && 'bg-fg-3')}
              style={{ width: size, height: size }} />
      )}
    </span>
  );
}
