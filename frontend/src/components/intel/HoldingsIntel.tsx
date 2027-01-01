"use client";
import { useMemo } from 'react';
import Link from 'next/link';
import { AlertTriangle, ExternalLink } from '@/components/ui/icons';
import { Panel } from '@/components/PageHeader';
import { Button } from '@/components/ui/Button';
import { ErrorState, LoadingBlock, StaleNote } from '@/components/ui/States';
import { apiPost } from '../../lib/api';
import { formatPct } from '../../lib/format';
import { usePostQuery } from '../../lib/useApi';
import type { HoldingIntel } from '../../types/intel';
import { stanceColor, phaseColor, PHASE_WORDS } from './format';
import { tint } from '../../lib/theme';

/** One holding: its health grade, news stance and trend, and the way to the details. */
export function HoldingCard({ h }: { h: HoldingIntel }) {
  if ('error' in h) {
    return (
      <div className="rounded-xl well p-4">
        <div className="ticker text-fg">{h.symbol}</div>
        <p className="mt-1 text-body-sm text-fg-2">We couldn’t check this one. {h.error}</p>
      </div>
    );
  }
  const sColor = stanceColor(h.news_stance);
  const pColor = phaseColor(h.phase);
  return (
    <div className="flex flex-col rounded-xl well p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="ticker text-fg">{h.symbol}</div>
          <div className="truncate text-caption text-fg-3">{h.company}</div>
        </div>
        {h.health_grade && (
          <span className="flex shrink-0 items-center gap-2 text-caption text-fg-2">
            Health
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/[0.08] text-body-sm font-bold text-fg">{h.health_grade}</span>
          </span>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <span className="rounded-md px-1.5 py-0.5 text-caption font-bold" style={{ color: sColor, background: tint(sColor, 10) }}>
          {h.news_stance === null ? 'No recent news' : `News ${h.news_stance}${h.news_rating === null ? '' : `, ${h.news_rating} of 100`}`}
        </span>
        {h.phase && (
          <span className="rounded-md px-1.5 py-0.5 text-caption font-semibold" style={{ color: pColor, background: tint(pColor, 10) }}>
            {PHASE_WORDS[h.phase] ?? h.phase}
          </span>
        )}
        {h.valuation_premium_pct !== null && h.valuation_premium_pct !== undefined && (
          <span className="rounded-md bg-white/[0.06] px-1.5 py-0.5 text-caption font-semibold tabular text-fg-2">
            P/E {formatPct(h.valuation_premium_pct, 0)} vs its average
          </span>
        )}
      </div>

      {h.top_red_flag && (
        <div className="mt-2 flex items-center gap-1.5 text-caption text-warn">
          <AlertTriangle size={10} className="shrink-0" />
          <span className="truncate">{h.top_red_flag}{(h.red_flag_count ?? 0) > 1 ? ` +${(h.red_flag_count ?? 0) - 1} more` : ''}</span>
        </div>
      )}

      {h.top_headline && (h.top_headline.link ? (
        <a
          href={h.top_headline.link}
          target="_blank"
          rel="noopener noreferrer"
          className="group mt-2 block min-h-11 border-t border-line pt-2 lg:min-h-0"
        >
          <p className="line-clamp-2 text-caption leading-snug text-fg-2 transition-colors group-hover:text-fg">
            {h.top_headline.title}
            <ExternalLink size={9} className="ml-1 inline opacity-0 group-hover:opacity-60" />
          </p>
        </a>
      ) : (
        <p className="mt-2 line-clamp-2 border-t border-line pt-2 text-caption leading-snug text-fg-2">
          {h.top_headline.title}
        </p>
      ))}

      <div className="mt-auto pt-1 lg:pt-3">
        <Link
          href={`/s/${encodeURIComponent(h.symbol)}?tab=fundamentals`}
          className="inline-flex min-h-11 items-center text-caption font-medium text-fg-2 hover:underline lg:min-h-0"
        >
          Open fundamentals
        </Link>
      </div>
    </div>
  );
}

/**
 * The checks behind each stock's Fundamentals tab, run across every open
 * position: health grade, news stance and trend, so a deteriorating holding surfaces itself. Readings, never calls.
 */
export default function HoldingsIntel({ positions }: { positions: { symbol: string }[] }) {
  // Re-run only when the set of symbols changes, not on every price tick.
  const symbolsKey = positions.map(p => p.symbol).sort().join(',');
  const body = useMemo(
    () => (symbolsKey ? { positions: symbolsKey.split(',').map(symbol => ({ symbol })) } : null),
    [symbolsKey],
  );
  const state = usePostQuery<{ holdings: HoldingIntel[] }>(body ? '/api/holdings-intel' : null, body, apiPost);
  const { data: res, error, loading, reload } = state;
  const data = res?.holdings ?? [];

  if (positions.length === 0) return null;

  return (
    <Panel level={2} id="holdings-intel-h" title="Your holdings, checked"
           aside={<Button variant="secondary" size="sm" loading={loading} onClick={reload}>Refresh</Button>}>
      <StaleNote state={state} className="mb-3" />
      {loading && data.length === 0 ? (
        <LoadingBlock className="text-center" label={`Checking the news and statements of ${positions.length === 1 ? 'your holding' : `${positions.length} holdings`}. The first time takes about 5 seconds for each.`} />
      ) : error && !res ? (
        <ErrorState error={error} title="Couldn't check your holdings" onRetry={reload} />
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {data.map((h) => <HoldingCard key={h.symbol} h={h} />)}
        </div>
      )}

      <p className="mt-3 border-t border-line pt-2 text-caption text-fg-3">
        These are the same checks as on each stock&apos;s Fundamentals tab. Information only, not
        investment advice or a recommendation.
      </p>
    </Panel>
  );
}
