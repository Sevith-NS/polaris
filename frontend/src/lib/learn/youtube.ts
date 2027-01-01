import 'server-only';
import { CONTENT } from './content';
import { viewsFrom } from './views';

/**
 * How often each lesson's videos were watched, asked from YouTube once a day for
 * everybody. Null without a key (YOUTUBE_API_KEY) or an answer, and then the page
 * doesn't offer to sort by it.
 */
export async function videoViews(): Promise<Record<string, number> | null> {
  const key = process.env.YOUTUBE_API_KEY;
  if (!key) return null;
  const ids = [...new Set(Object.values(CONTENT).flatMap((lesson) => lesson.videos.map((v) => v.id)))].slice(0, 50); // the most it takes
  try {
    const res = await fetch(`https://www.googleapis.com/youtube/v3/videos?part=statistics&fields=items(id,statistics/viewCount)&id=${ids.join(',')}`, {
      headers: { 'x-goog-api-key': key }, // not in the address, so it can't end up in a log
      next: { revalidate: 86_400 },
      signal: AbortSignal.timeout(3000),
    });
    return res.ok ? viewsFrom(await res.json(), res.headers.get('date')) : null;
  } catch {
    return null;
  }
}
