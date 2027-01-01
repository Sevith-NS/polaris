import { ExternalLink } from '@/components/ui/icons';
import { timeAgo } from '@/lib/format';
import type { NarrativeSources } from '@/types/intel';

/** What an AI text was written from: folded away, with every headline and a link to it. */
export function Sources({ sources }: { sources: NarrativeSources }) {
  if (!sources.profile && sources.news.length === 0) return null;
  const label = [
    sources.profile && `the ${sources.profile} company profile`,
    sources.news.length > 0 && `${sources.news.length} ${sources.news.length === 1 ? 'headline' : 'headlines'}`,
  ].filter(Boolean).join(' and ');
  return (
    <details className="group rounded-xl well p-4">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 text-body-sm text-fg-2 hover:text-fg">
        <span>Written from {label}</span>
        <span aria-hidden="true" className="text-caption text-fg-3 group-open:hidden">Show</span>
        <span aria-hidden="true" className="hidden text-caption text-fg-3 group-open:inline">Hide</span>
      </summary>
      {sources.news.length > 0 && (
        <ul className="mt-2 flex flex-col divide-y divide-line">
          {sources.news.map((n) => (
            <li key={`${n.title}-${n.published}`} className="flex flex-col pb-0.5 pt-2.5 lg:gap-0.5 lg:pb-2.5">
              <span className="text-caption text-fg-3">
                {[n.outlet, n.published && timeAgo(n.published)].filter(Boolean).join(' · ')}
              </span>
              {n.link ? (
                <a href={n.link} target="_blank" rel="noopener noreferrer"
                   className="inline-flex min-h-11 items-center gap-1.5 text-body-sm text-fg-2 underline-offset-4 hover:text-fg hover:underline lg:min-h-0 lg:items-start">
                  {n.title}
                  <ExternalLink size={12} aria-hidden="true" className="shrink-0 lg:mt-1" />
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
              ) : <span className="text-body-sm text-fg-2">{n.title}</span>}
            </li>
          ))}
        </ul>
      )}
    </details>
  );
}
