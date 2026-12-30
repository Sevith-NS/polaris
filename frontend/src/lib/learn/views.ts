/** YouTube's rules: a view count may be kept for 30 days at most. */
const KEEP_MS = 30 * 86_400_000;

/** How often each video was watched, from YouTube's answer and the moment it was sent. Null when there's nothing to use. */
export function viewsFrom(answer: unknown, sentAt: string | null, now = Date.now()): Record<string, number> | null {
  const sent = Date.parse(sentAt ?? '');
  if (!(now - sent <= KEEP_MS)) return null;
  const items = (answer as { items?: unknown } | null)?.items;
  if (!Array.isArray(items)) return null;
  const views = Object.fromEntries(items.flatMap((item: { id?: string; statistics?: { viewCount?: string } }) => {
    const count = Number(item?.statistics?.viewCount);
    return item?.id && Number.isFinite(count) ? [[item.id, count]] : [];
  }));
  return Object.keys(views).length ? views : null;
}

/** Most watched first. The ones without a count come last, in the order they were. */
export const byViews = <T extends { id: string }>(videos: T[], views: Record<string, number>): T[] =>
  [...videos].sort((a, b) => (views[b.id] ?? -1) - (views[a.id] ?? -1));
