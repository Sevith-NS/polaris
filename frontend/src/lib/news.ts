// Headlines about the companies one person holds or follows.

import type { NewsArticle } from '../types/intel';

/** Each company's news is read from three or four feeds, so there is a limit. */
const MAX_COMPANIES = 10;

export type Story = NewsArticle & { /** Every company it was found under. */ symbols: string[] };

/** Whose news to read: what is held, largest first, then what is on a list. `total` is how many there are in all. */
export function followed(held: string[], listed: string[]): { symbols: string[]; total: number } {
  const all = [...new Set([...held, ...listed])];
  return { symbols: all.slice(0, MAX_COMPANIES), total: all.length };
}

/** What the stories are about, and what they leave out. */
export function covers(mode: 'real' | 'paper', held: number, listed: number, total: number): string {
  const owned = mode === 'real' ? 'your real holdings' : 'your paper portfolio';
  const from = [held && owned, listed && 'your watchlists'].filter(Boolean).join(' and ');
  const rest = total <= MAX_COMPANIES ? ''
    : held ? ` This covers ${MAX_COMPANIES} of the ${total}, largest holdings first.` : ` This covers the first ${MAX_COMPANIES} of the ${total}.`;
  return `About ${from}.${rest}`;
}

/** Feeds append " - Outlet" to titles; the outlet is already shown beside it. */
export function cleanTitle(a: Pick<NewsArticle, 'title' | 'source'>): string {
  return a.source && a.title.endsWith(` - ${a.source}`) ? a.title.slice(0, -(a.source.length + 3)) : a.title;
}

const sameAs = (a: NewsArticle) => cleanTitle(a).toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();
/** Feeds write times in different zones, so they are compared as moments. Without a time, a story counts as the oldest. */
const timeOf = (a: NewsArticle) => (a.published && Date.parse(a.published)) || 0;

/** Every company's headlines as one list, newest first. A repeated one is shown once, in its newest copy, with all its companies. */
export function mergeNews(reads: { symbol: string; articles: NewsArticle[] }[]): Story[] {
  const stories = new Map<string, Story>();
  for (const { symbol, articles } of reads) {
    for (const a of articles) {
      const key = sameAs(a);
      const had = stories.get(key);
      const symbols = [...new Set([...(had?.symbols ?? []), symbol])];
      stories.set(key, { ...(had && timeOf(had) >= timeOf(a) ? had : a), symbols });
    }
  }
  return [...stories.values()].sort((a, b) => timeOf(b) - timeOf(a));
}
