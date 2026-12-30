import Link from 'next/link';
import { ExternalLink } from '@/components/ui/icons';
import { Tone } from '@/components/ui/Tone';
import { timeAgo } from '@/lib/format';
import { cleanTitle } from '@/lib/news';
import type { NewsArticle } from '@/types/intel';

/** One story: what it says, where it's from and its tone, with its category or the companies it's about. */
export function Headline({ a, category, symbols }: {
  a: Pick<NewsArticle, 'title' | 'link' | 'source' | 'published' | 'sentiment_score'>; category?: string; symbols?: string[];
}) {
  const body = (
    <>
      <span className="flex min-w-0 flex-col gap-1">
        <span className="text-body-sm font-medium text-fg group-hover:underline group-hover:underline-offset-4">
          {cleanTitle(a)}
          {a.link && <ExternalLink size={12} aria-hidden="true" className="ml-1.5 inline align-baseline text-fg-3" />}
        </span>
        <span className="flex flex-wrap items-center gap-x-2 text-caption text-fg-3">
          {category && <span>{category}</span>}
          {a.source && <>{category && <span aria-hidden="true">·</span>}<span>{a.source}</span></>}
          {a.published && <>{(category || a.source) && <span aria-hidden="true">·</span>}<time dateTime={a.published}>{timeAgo(a.published)}</time></>}
        </span>
      </span>
      <Tone score={a.sentiment_score} className="shrink-0 pt-0.5" />
    </>
  );
  return (
    <li className="border-b border-line last:border-b-0">
      {a.link ? (
        <a href={a.link} target="_blank" rel="noopener noreferrer"
           className="group flex items-start justify-between gap-4 py-3">
          {body}
          <span className="sr-only">(opens in a new tab)</span>
        </a>
      ) : (
        <div className="flex items-start justify-between gap-4 py-3">{body}</div>
      )}
      {symbols && (
        <p className="-mt-3 flex flex-wrap gap-x-4 lg:pb-1">
          <span className="sr-only">About</span>
          {symbols.map((s) => (
            <Link key={s} href={`/s/${encodeURIComponent(s)}`}
                  className="ticker inline-flex min-h-11 min-w-11 items-center text-caption text-fg-2 underline-offset-4 hover:text-fg hover:underline lg:min-h-8">
              {s}
            </Link>
          ))}
        </p>
      )}
    </li>
  );
}
