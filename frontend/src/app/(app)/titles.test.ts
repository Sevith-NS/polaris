import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import type { Metadata } from 'next';
import { resolveTitle } from 'next/dist/lib/metadata/resolvers/resolve-title';

const here = dirname(fileURLToPath(import.meta.url));
const pages = readdirSync(here, { recursive: true, encoding: 'utf8' }).filter((f) => /(^|\/)page\.tsx$/.test(f)).map(dirname);

/** The tab title of a page, worked out as Next does: each layout's title fills the template of the nearest title above it. */
async function titleOf(page: string): Promise<string> {
  let title = resolveTitle({ default: 'Polaris', template: '%s · Polaris' }, null);
  const dirs = page.split('/').map((_, i, parts) => join(here, ...parts.slice(0, i + 1)));
  for (const dir of dirs) {
    if (!existsSync(join(dir, 'layout.tsx'))) continue;
    const { metadata } = (await import(join(dir, 'layout.tsx'))) as { metadata?: Metadata };
    if (metadata?.title) title = resolveTitle(metadata.title, title.template);
  }
  return title.absolute;
}

test('every signed-in page names itself in the browser tab', async () => {
  const titles = Object.fromEntries(await Promise.all(pages.filter((p) => !p.startsWith('s/')).map(async (p) => [p, await titleOf(p)])));
  assert.deepEqual(titles, {
    alerts: 'Alerts · Polaris', institutions: 'Institutions · Polaris', 'institutions/short-interest': 'Short interest · Polaris', 'institutions/fii-dii': 'FII and DII · Polaris', 'institutions/order-book': 'Order book · Polaris', 'institutions/global-flows': 'Global flows · Polaris', fund: 'Your fund · Polaris', 'fund/[story]': 'Your fund · Polaris', home: 'Home · Polaris', news: 'News · Polaris', watchlists: 'Watchlists · Polaris',
    markets: 'Markets · Polaris', 'markets/movers': 'Movers · Polaris', 'markets/ideas': 'Ideas · Polaris',
    'markets/levels': 'Levels · Polaris', 'markets/screens': 'Screens · Polaris',
    portfolio: 'Portfolio · Polaris', 'portfolio/performance': 'Performance · Polaris',
    'portfolio/allocation': 'Allocation · Polaris', 'portfolio/activity': 'Activity · Polaris',
    'portfolio/risk': 'Risk · Polaris', 'portfolio/journal': 'Journal · Polaris',
    settings: 'Settings · Polaris', 'settings/brokers/callback': 'Settings · Polaris', 'settings/brokers/callback/[broker]': 'Settings · Polaris',
  });
});
