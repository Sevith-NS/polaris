import { Headline } from '@/components/Headline';
import { PAGES, type PageId, type Standing } from '@/lib/sneak-peek';
import { PeekMark } from './PeekMark';
import { Still } from './Still';
import { Waitlist } from './Waitlist';

/** A page that isn't open yet: a picture of it, what you'd do there, and the waitlist (docs/DESIGN.md §9.8). */
export function SneakPeek({ page, standing }: { page: PageId; standing: Standing }) {
  const { path, over, headline, points } = PAGES[page];
  return (
    <div className="flex flex-col gap-8">
      <Headline over={<><span>{over}</span><PeekMark /></>}>{headline}</Headline>
      <div className="grid items-start gap-8 xl:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="flex flex-col gap-8">
          <Still id={page} />
          <dl className="grid gap-x-10 gap-y-5 sm:grid-cols-3">
            {points.map(([term, words]) => <div key={term}><dt className="text-body-sm font-medium">{term}</dt><dd className="mt-1 text-pretty text-body-sm text-fg-2">{words}</dd></div>)}
          </dl>
        </div>
        <Waitlist standing={standing} next={path} />
      </div>
    </div>
  );
}
