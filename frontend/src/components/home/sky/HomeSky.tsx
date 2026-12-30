'use client';

import { BrokerNotices, RealFootnote } from '@/components/portfolio/BrokerNotes';
import { Button } from '@/components/ui/Button';
import { EmptyState, ErrorState, LoadingBlock, Skeleton, StaleNote } from '@/components/ui/States';
import { BROKER_LABEL } from '@/lib/brokers';
import { formatList } from '@/lib/format';
import { dayLabel, homeSentence, moveNotes, oldNote } from '@/lib/homeSky';
import { readStatus } from '@/lib/real';
import { hasGaps } from '@/lib/useQuotes';
import { Sky } from './Sky';
import { More, NotYours, PaperLink, Yours } from './SkySide';
import { StarCard } from './StarCard';
import type { HomeSkyData, ReadySky } from './useHomeSky';

const DAY = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
const TIME = new Intl.DateTimeFormat('en-GB', { hour: 'numeric', minute: '2-digit', hour12: true });
const heading = 'mb-8 max-w-[56rem] text-[28px] font-normal leading-[34px] tracking-[-0.03em] md:text-[40px] md:leading-[46px]';

/** As tall as what is on its way, so the panels below stay where they are. */
function Waiting({ doing }: { doing: string }) {
  return (
    <>
      <h1 className={heading}>
        <span className="sr-only">Home</span>
        <Skeleton className="my-[5px] h-6 w-full md:my-2 md:h-[30px]" /><Skeleton className="my-[5px] h-6 w-2/3 md:my-2 md:h-[30px]" />
      </h1>
      <LoadingBlock lines={25} label={doing} />
    </>
  );
}

const WORDS = {
  real: { one: 'one of your holdings', size: 'a bigger star is a bigger holding', list: 'Your holdings' },
  paper: { one: 'one of your paper positions', size: 'a bigger star is a bigger position', list: 'Your paper positions' },
  companies: { one: 'a large company', size: 'a bigger star had more money traded in it', list: 'Large companies' },
};

function Ready({ sky }: { sky: ReadySky }) {
  const { kind, stars, day, noRate, markets, prices, real } = sky;
  const words = WORDS[kind];
  const when = day.name ? `on ${day.name}` : 'today';
  const currency = kind === 'paper' && sky.book ? sky.book.account.currency : real.totals.base;
  const total = noRate ? null : stars.reduce((sum, s) => sum + s.value, 0);
  // Without their holdings, getting them back matters more than how the companies did.
  const ended = kind === 'companies' ? real.reads.filter((r) => readStatus(r) === 'needs_reconnect') : [];
  const title = ended.length ? `Reconnect ${formatList([...new Set(ended.flatMap((r) => (r.account.broker ? BROKER_LABEL[r.account.broker] : [])))])} to see your day.`
    : homeSentence(kind, { stars, day, currency, markets, noRate });
  const side = kind === 'companies' ? <NotYours sky={sky} /> : <Yours sky={sky} />;
  const notes = moveNotes(stars, day, kind === 'companies' ? stars[0]?.currency ?? '' : currency);
  const old = oldNote(stars);
  const outage = prices.error !== null || hasGaps(prices.data);

  return (
    <>
      <h1 className={heading}><span className="text-silver box-decoration-clone">{title}</span></h1>
      {kind === 'real' && <BrokerNotices reads={real.reads} reload={real.reload} className="mb-6" />}
      <StaleNote state={prices} className="mb-6" />
      {stars.some((s) => s.move !== null) ? (
        <Sky stars={stars} markets={markets} label={`${words.list} by the day’s move`}
             card={({ id }) => {
               const star = stars.find((s) => s.id === id)!;
               return <StarCard star={star} day={dayLabel(star, day)} yours={kind !== 'companies'} total={total} currency={currency} />;
             }}
             more={(unnamed) => <More sky={sky} unnamed={unnamed} />}
             note={`Each star is ${words.one}, and ${words.size}. Its trail shows how far the price moved ${when}.`}>
          {side}
        </Sky>
      ) : (
        <div className="flex flex-col gap-6">
          {side}
          <EmptyState title="No stars right now" className="max-w-prose"
                      action={outage && <Button variant="secondary" loading={prices.loading} onClick={prices.reload}>Try again</Button>}>
            {outage ? 'Each star needs a price for the day, and the price feed isn’t answering. It usually recovers within a few minutes.'
              : `The price feed doesn’t know how far ${formatList(stars.map((s) => s.name))} moved, so there’s no star to show.`}
          </EmptyState>
        </div>
      )}
      <div className="mt-6 flex max-w-prose flex-col gap-1 text-caption text-fg-3">
        {old && <p className="text-warn">{old}</p>}
        <p>{kind === 'real' && <><RealFootnote totals={{ ...real.totals, noRate: false }} />{' '}</>}Prices are delayed, from Yahoo Finance.{notes.map((note) => ` ${note}`)}</p>
        <PaperLink sky={sky} />
      </div>
    </>
  );
}

/** The top of Home (docs/DESIGN.md §9.1): the date, one sentence about the day, what you own is worth, and the sky. */
export function HomeSky({ sky }: { sky: HomeSkyData }) {
  const { state, now, day } = sky;
  return (
    <section aria-label="Your day" className="relative">
      <div aria-hidden="true" className="sky-night" />
      <p className="mb-3 min-h-5 text-body-sm text-fg-2">{now && `${DAY.format(now)}, ${TIME.format(now)}`}</p>
      {state === 'failed' ? (
        <>
          <h1 className={heading}><span className="text-silver">We couldn’t load your portfolio.</span></h1>
          <ErrorState error={sky.error} title="Your stars aren’t here yet" onRetry={sky.retry} retrying={sky.retrying} className="max-w-prose" />
        </>
      ) : state === 'waiting' || !now || !day ? <Waiting doing={sky.doing} /> : <Ready sky={{ ...sky, now, day }} />}
    </section>
  );
}
