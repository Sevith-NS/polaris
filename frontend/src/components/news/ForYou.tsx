'use client';

import { BrokerNotices } from '@/components/portfolio/BrokerNotes';
import { Button, ButtonLink } from '@/components/ui/Button';
import { EmptyState, ErrorState, LoadingBlock, StaleNote } from '@/components/ui/States';
import { formatList } from '@/lib/format';
import { Headline } from './Headline';
import type { useFollowing, useNewsAbout } from './useForYou';

/** Ten companies can have 300 stories. Older ones are on each stock's own News tab. */
const SHOWN = 50;

function Gap({ children, onRetry, retrying }: { children: string; onRetry: () => void; retrying: boolean }) {
  return (
    <div role="status" className="flex flex-wrap items-center gap-x-2 text-body-sm text-warn">
      <p>{children}</p>
      <Button variant="ghost" size="sm" loading={retrying} onClick={onRetry}>Try again</Button>
    </div>
  );
}

/** Headlines about the companies someone holds or follows, each marked with its symbols. */
export function ForYou({ following, news }: { following: ReturnType<typeof useFollowing>; news: ReturnType<typeof useNewsAbout> }) {
  const { state, symbols, unread } = following;
  if (state === 'waiting') return <LoadingBlock lines={8} label="Finding what you hold and follow" />;
  const brokers = <BrokerNotices reads={unread} reload={following.readAgain} />;
  if (state === 'failed') {
    return (
      <>
        {brokers}
        <ErrorState error={following.error} title="Couldn't load what you hold and follow" onRetry={following.retry} retrying={following.retrying} />
      </>
    );
  }
  if (state === 'none') {
    return (
      <>
        {brokers}
        <EmptyState title={unread.length ? 'Nothing to show right now' : 'You don’t hold or follow anything yet'} className="glass rounded-2xl p-6"
                    action={<ButtonLink href="/watchlists">Go to Watchlists</ButtonLink>}>
          Add a company to a watchlist and its headlines show here.
        </EmptyState>
      </>
    );
  }

  const { stories, failed } = news;
  return (
    <section aria-label="Headlines for you" className="glass flex min-w-0 flex-col gap-3 rounded-2xl p-5 md:p-6">
      <p className="max-w-prose text-body-sm text-fg-2">{following.about}</p>
      {brokers}
      {following.noHoldings && <Gap onRetry={following.retry} retrying={following.retrying}>We couldn’t read what you hold, so this is only about your watchlists.</Gap>}
      {following.noLists && <Gap onRetry={following.retry} retrying={following.retrying}>We couldn’t read your watchlists, so this is only about what you hold.</Gap>}
      {news.first ? <LoadingBlock lines={8} label={`Reading news about ${symbols.length === 1 ? symbols[0] : `${symbols.length} companies`}`} />
        : failed.length === symbols.length ? <ErrorState error={news.error} title="Couldn't load your news" onRetry={news.retry} retrying={news.retrying} />
        : (
          <>
            {failed.length > 0 && <Gap onRetry={news.retry} retrying={news.retrying}>{`News about ${formatList(failed)} couldn’t be read right now.`}</Gap>}
            <StaleNote state={news.old} what="headlines" />
            {stories.length ? (
              <>
                <ul>{stories.slice(0, SHOWN).map((s) => <Headline key={`${s.title} ${s.published}`} a={s} symbols={s.symbols} />)}</ul>
                {stories.length > SHOWN && (
                  <p className="text-caption text-fg-3">These are the newest {SHOWN} of {stories.length} stories. Open a symbol and select News to see more about it.</p>
                )}
              </>
            ) : (
              <EmptyState title="No recent headlines">The feeds have nothing new about what you hold or follow. Check back later.</EmptyState>
            )}
          </>
        )}
    </section>
  );
}
