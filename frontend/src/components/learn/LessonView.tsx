import Link from 'next/link';
import { PeekMark } from '@/components/sneak-peek/PeekMark';
import { Still } from '@/components/sneak-peek/Still';
import { Waitlist } from '@/components/sneak-peek/Waitlist';
import { buttonClass } from '@/components/ui/Button';
import { CONTENT } from '@/lib/learn/content';
import { lessonOf } from '@/lib/learn/lessons';
import type { Standing } from '@/lib/sneak-peek';
import { Finish } from './Finish';
import { Game } from './Game';
import { Headline } from '@/components/Headline';
import { TalkAboutIt } from './TalkAboutIt';
import { WatchNext } from './WatchNext';

/**
 * One lesson: its game, a button to finish it, and what to watch and read after. `views` are YouTube's own counts.
 * A lesson that isn't open yet has a `standing`, and shows a picture of the game instead. The videos and links stay open to everyone.
 */
export function LessonView({ id, views, mine, standing }: { id: string; views: Record<string, number> | null; mine: string[]; standing: Standing | null }) {
  const { headline, intro, videos, threads } = CONTENT[id];
  const lesson = lessonOf(id);
  const locked = standing !== null;
  return (
    <div className="relative flex flex-col gap-10">
      <div aria-hidden="true" className="sky-night" />
      <div className="flex flex-col gap-3">
        <Headline over={<><Link href="/learn" className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-fg lg:min-h-6">Back to the map</Link><span>{lesson?.title}, about 5 minutes</span>{locked && <PeekMark />}</>}>{headline}</Headline>
        <div className="max-w-[46rem]">
          {locked && <p className="mb-1 text-body-sm text-fg-3">What you’ll do in this lesson</p>}
          <p className="text-body text-fg-2">{locked ? lesson?.play : intro}</p>
        </div>
      </div>
      {locked ? (
        <div className="grid items-start gap-8 xl:grid-cols-[minmax(0,1fr)_21rem]">
          <div>
            <Still id={`lesson-${id}`} />
            <p className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3 text-body-sm text-fg-2">
              Two lessons are open to everyone.
              <Link href={`/learn/${mine[0]}`} className={buttonClass('secondary')}>Play one of them</Link>
            </p>
          </div>
          <Waitlist standing={standing} next={`/learn/${id}`} />
        </div>
      ) : <><Game id={id} /><Finish id={id} mine={mine} /></>}
      <section aria-labelledby="watch-next" className="glass rounded-2xl p-5 md:p-7">
        <WatchNext videos={videos} views={views} />
        <TalkAboutIt threads={threads} />
      </section>
    </div>
  );
}
