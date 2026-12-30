'use client';

import clsx from 'clsx';
import { usePathname, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { ArrowUpRight } from '@/components/ui/icons';
import { Segmented } from '@/components/ui/Segmented';
import { formatCompact } from '@/lib/format';
import { byViews } from '@/lib/learn/views';
import type { Video } from '@/types/learn';

/**
 * Videos that play inside the page. Nothing is loaded from YouTube before
 * somebody presses play, one plays at a time, and nothing is drawn over the
 * player. YouTube's rules also ask for its titles and counts as they are.
 */
export function WatchNext({ videos, views }: { videos: Video[]; views: Record<string, number> | null }) {
  const pathname = usePathname();
  const asked = useSearchParams().get('videos') === 'watched';
  const watched = views !== null && asked;
  const order = (next: 'ours' | 'watched') => window.history.replaceState(null, '', next === 'watched' ? `${pathname}?videos=watched` : pathname);
  const [playing, setPlaying] = useState<string | null>(null);
  const video = videos.find((v) => v.id === playing);
  const listed = watched ? byViews(videos, views) : videos;

  return (
    <>
      <header className="flex flex-wrap items-start justify-between gap-4">
        <h2 id="watch-next" className="text-h3 font-normal tracking-[-0.02em]">Watch next</h2>
        {views && (
          <div className="flex flex-col gap-2 sm:items-end">
            <Segmented label="Order of the videos" value={watched ? 'watched' : 'ours'} onChange={order} options={[{ id: 'ours', label: 'Our order' }, { id: 'watched', label: 'Most watched' }]} />
            <p className="text-caption text-fg-3">Views come from YouTube</p>
          </div>
        )}
      </header>
      <div className={clsx('mt-5 grid gap-x-8 gap-y-6', video && 'lg:grid-cols-[minmax(0,1fr)_19rem]')}>
        {video && (
          <div className="min-w-0">
            <div className="aspect-video w-full overflow-hidden rounded-md bg-ink-0">
              <iframe key={video.id} src={`https://www.youtube-nocookie.com/embed/${video.id}?autoplay=1&playsinline=1&rel=0`} title={video.title}
                      allow="autoplay; encrypted-media; fullscreen; picture-in-picture" referrerPolicy="strict-origin-when-cross-origin" className="h-full w-full border-0" />
            </div>
            <a href={`https://www.youtube.com/watch?v=${video.id}`} target="_blank" rel="noopener"
               className="mt-2 inline-flex min-h-11 items-center gap-1.5 text-body-sm text-fg-2 hover:text-fg">Open it on YouTube <ArrowUpRight size={14} /></a>
          </div>
        )}
        <ul className={clsx('grid content-start gap-x-8 gap-y-6', video ? 'sm:grid-cols-2 lg:grid-cols-1' : 'lg:grid-cols-3')}>
          {listed.map((v) => {
            const on = v.id === playing;
            return (
              <li key={v.id}>
                <button type="button" aria-pressed={on} onClick={() => setPlaying(v.id)} className="group flex w-full items-start gap-4 rounded-md text-left">
                  <span className={clsx('well relative grid aspect-video shrink-0 place-items-center rounded-md transition-colors duration-fast group-hover:border-white/30', video ? 'w-32' : 'w-32 sm:w-[9.5rem]', on && '!border-white/50')}>
                    <svg width={34} height={34} viewBox="0 0 34 34" aria-hidden="true">
                      <circle cx={17} cy={17} r={16.25} fill="none" strokeWidth={1.5} className="stroke-white/60" /><path d="M14 11.5L23 17L14 22.5Z" className="fill-fg" />
                    </svg>
                    {!video && <span aria-hidden="true" className="absolute bottom-1.5 right-2 text-caption text-fg-3 max-sm:hidden">YouTube</span>}
                  </span>
                  <span className="min-w-0">
                    <span className="sr-only">Play </span>
                    <span className="block text-body-sm text-fg underline-offset-4 group-hover:underline">{v.title}</span>
                    <span className="mt-1 block text-caption text-fg-3">{v.by}<span className={clsx(!video && 'sm:sr-only')}> on YouTube</span>{views?.[v.id] !== undefined && `, ${formatCompact(views[v.id])} views`}{on && ', playing'}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </>
  );
}
