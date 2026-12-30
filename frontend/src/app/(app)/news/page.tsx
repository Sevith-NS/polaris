'use client';

import clsx from 'clsx';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { ForYou } from '@/components/news/ForYou';
import { Headline } from '@/components/news/Headline';
import { useFollowing, useNewsAbout } from '@/components/news/useForYou';
import { Button } from '@/components/ui/Button';
import { RefreshCw } from '@/components/ui/icons';
import { EmptyState, ErrorState, LoadingBlock, StaleNote } from '@/components/ui/States';
import { LinkTabs, Tabs } from '@/components/ui/Tabs';
import { useApi, type ApiState } from '@/lib/useApi';

interface Article {
  title: string;
  /** Null when the feed's link wasn't plain http(s). */
  link: string | null;
  source: string | null;
  published: string | null;
  sentiment_score: number;
  sentiment: string;
  category: string;
}

interface CategoryData {
  articles: Article[];
  /** Null when no headline could be read. */
  mood_index: number | null;
}

interface NewsData {
  overall_mood_index: number | null;
  categories: Record<string, CategoryData>;
  latest: Article[];
}

const CATEGORY_LABELS: Record<string, string> = {
  markets: 'Markets',
  economy: 'Economy',
  crypto: 'Crypto',
  commodities: 'Commodities',
  forex: 'Forex',
  asia: 'Asia',
  europe: 'Europe',
  tech: 'Tech',
};

const label = (key: string) => CATEGORY_LABELS[key] ?? key;

/** Tone index on 0 to 100, where 50 is neutral. */
function moodWord(index: number | null) {
  return index === null ? 'Unavailable' : index >= 55 ? 'Positive' : index <= 45 ? 'Negative' : 'Neutral';
}

function MoodBar({ index }: { index: number | null }) {
  if (index === null) return <span aria-hidden="true" className="text-caption text-fg-3">Unavailable</span>;
  const word = moodWord(index);
  return (
    <span aria-hidden="true" className="relative h-1.5 w-full bg-white/[0.06]">
      <span className={clsx('absolute inset-y-0 left-0',
        word === 'Positive' ? 'bg-up' : word === 'Negative' ? 'bg-down' : 'bg-fg-3')}
            style={{ width: `${Math.max(0, Math.min(100, index))}%` }} />
      <span className="absolute inset-y-0 left-1/2 w-px bg-fg-3" />
    </span>
  );
}

/** News for everyone: overall tone, and headlines by category. */
function Markets({ news, asked, onCategory }: { news: ApiState<NewsData>; /** The category in the address. */ asked: string | null; onCategory: (key: string) => void }) {
  const { data, error, loading, reload } = news;
  const keys = data ? Object.keys(data.categories) : [];
  const category = asked !== null && keys.includes(asked) ? asked : 'all';
  const articles = !data ? [] : category === 'all' ? data.latest : data.categories[category]?.articles ?? [];

  if (loading && !data) return <LoadingBlock lines={8} label="Loading news" />;
  if (error && !data) return <ErrorState error={error} title="Couldn't load the news" onRetry={reload} />;
  if (!data) return null;
  return (
    <>
      <StaleNote state={news} what="headlines" />
      <div className="flex flex-wrap items-baseline gap-x-8 gap-y-1 border-b border-line pb-4">
        <p className="flex items-baseline gap-3">
          <span className="text-body-sm text-fg-2">Overall tone</span>
          {data.overall_mood_index !== null && <span className="text-h4 font-bold tabular">{data.overall_mood_index}</span>}
          <span className="text-body-sm text-fg-2">{data.overall_mood_index !== null && 'of 100 · '}{moodWord(data.overall_mood_index)}</span>
        </p>
        <p className="text-caption text-fg-3">0 is all negative, 50 neutral, 100 all positive.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <section aria-label="Headlines" className="glass flex min-w-0 flex-col gap-2 rounded-2xl p-5 md:p-6">
          <Tabs idPrefix="news" label="Category" value={category} onChange={onCategory}
                tabs={[{ id: 'all', label: 'All' }, ...keys.map((k) => ({ id: k, label: label(k) }))]} />
          <div role="tabpanel" id={`news-panel-${category}`} aria-labelledby={`news-tab-${category}`}>
            {articles.length ? (
              <ul>{articles.map((a, i) => <Headline key={`${a.link ?? a.title}-${i}`} a={a} category={label(a.category)} />)}</ul>
            ) : (
              <EmptyState title="No headlines here right now" className="mt-4">
                Feeds refresh every few minutes. Try another category or check back shortly.
              </EmptyState>
            )}
          </div>
        </section>

        <section aria-labelledby="tone-h" className="glass rounded-2xl p-5 md:p-6 flex flex-col gap-3">
          <h2 id="tone-h" className="flex items-center gap-3 text-micro uppercase text-fg"><span aria-hidden="true" className="ring-dot text-fg" />Tone by category</h2>
          <ul className="flex flex-col">
            {keys.map((k) => {
              const idx = data.categories[k].mood_index;
              return (
                <li key={k}>
                  <button type="button" onClick={() => onCategory(category === k ? 'all' : k)}
                          aria-pressed={category === k}
                          aria-label={`${label(k)}: ${idx === null ? '' : `${idx} of 100, `}${moodWord(idx)}`}
                          className={clsx('grid min-h-11 w-full grid-cols-[6rem_1fr_2rem] items-center gap-3 text-left text-body-sm',
                            category === k ? 'font-medium text-fg' : 'text-fg-2 hover:text-fg')}>
                    <span>{label(k)}</span>
                    <MoodBar index={idx} />
                    <span className="text-right tabular">{idx}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="text-caption text-fg-3">Select a category to filter the headlines.</p>
        </section>
      </div>
    </>
  );
}

type Tab = 'for-you' | 'markets';

function NewsPage() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const following = useFollowing();
  const asked = params.get('tab');
  // Without a tab in the address, For you opens for someone who has something to follow, Markets for anyone else.
  const tab: Tab | null = asked === 'for-you' || asked === 'markets' ? asked
    : following.state === 'waiting' ? null
    : following.state === 'ready' || following.unread.length ? 'for-you' : 'markets';
  const mine = useNewsAbout(tab === 'for-you' && following.state === 'ready' ? following.symbols : []);
  const markets = useApi<NewsData>(tab === 'markets' ? '/api/news' : null);
  const open = tab === 'for-you' ? { reload: mine.reload, refreshing: mine.loading && !mine.first } : { reload: markets.reload, refreshing: markets.loading && Boolean(markets.data) };
  const nothingToRefresh = tab === null || (tab === 'for-you' && following.state !== 'ready');

  // The open tab links to where one already is, so it's marked as open with a category, or no tab, in the address.
  const here = pathname + (params.size ? `?${params}` : '');
  const hrefOf = (t: Tab) => (t === tab ? here : `${pathname}?tab=${t}`);
  const setCategory = (key: string) =>
    router.replace(`${pathname}?tab=markets${key === 'all' ? '' : `&category=${encodeURIComponent(key)}`}`, { scroll: false });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-silver text-h2 font-normal tracking-[-0.03em] md:text-[40px] md:leading-[44px]">News</h1>
          <p className="max-w-prose text-body-sm text-fg-2">
            Headlines from public feeds, each scored for tone by a sentiment model. Tone is not a forecast.
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={open.reload} loading={open.refreshing} disabled={nothingToRefresh}>
          <RefreshCw size={14} aria-hidden="true" /> Refresh
        </Button>
      </div>

      <LinkTabs label="News" exact tabs={[{ href: hrefOf('for-you'), label: 'For you' }, { href: hrefOf('markets'), label: 'Markets' }]} />

      {tab === null ? <LoadingBlock lines={8} label="Finding what you hold and follow" />
        : tab === 'for-you' ? <ForYou following={following} news={mine} />
        : <Markets news={markets} asked={params.get('category')} onCategory={setCategory} />}
    </div>
  );
}

export default function News() {
  return <Suspense fallback={<LoadingBlock lines={8} label="Loading news" />}><NewsPage /></Suspense>;
}
