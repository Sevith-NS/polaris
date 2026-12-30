import clsx from 'clsx';
import Link from 'next/link';
import { buttonClass } from '@/components/ui/Button';
import { GROUPS, type State } from '@/lib/learn/lessons';
import { LessonStar, STATE_WORDS } from './LessonStar';

/** The same lessons in rows. The whole row opens a lesson that's open. */
export function LessonList({ state, className }: { state: (id: string) => State; className?: string }) {
  return (
    <div className={clsx('grid gap-x-12 gap-y-10 md:grid-cols-2', className)}>
      {GROUPS.map((g) => (
        <section key={g.name} aria-label={g.name}>
          <h2 className="mb-2 text-body-sm font-normal text-fg-3">{g.name}</h2>
          <ul className="divide-y divide-white/[0.08] border-t border-white/[0.08]">
            {g.lessons.map((l) => {
              const s = state(l.id);
              return (
                <li key={l.id} className="group relative flex min-h-14 items-center gap-3 py-2">
                  <span className="grid w-7 shrink-0 place-items-center"><LessonStar state={s} scale={s === 'next' ? 0.6 : 0.75} /></span>
                  {s === 'later' ? <span className="min-w-0 flex-1 text-body-sm text-fg-3">{l.title}</span> : (
                    <Link href={`/learn/${l.id}`} className="min-w-0 flex-1 text-body-sm font-medium underline-offset-4 after:absolute after:inset-0 group-hover:underline">{l.title}</Link>
                  )}
                  {s === 'next' ? <span aria-hidden="true" className={buttonClass('primary', 'sm')}>Start the lesson</span>
                    : <span className="shrink-0 text-caption text-fg-3">{STATE_WORDS[s]}</span>}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
