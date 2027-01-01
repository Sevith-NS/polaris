import Link from 'next/link';
import type { ReactNode } from 'react';
import { BrokerNotices } from '@/components/portfolio/BrokerNotes';
import { ALL_REAL } from '@/components/portfolio/selection';
import { ButtonLink } from '@/components/ui/Button';
import { Change } from '@/components/ui/Change';
import { ModeBadge } from '@/components/ui/ModeBadge';
import { BROKER_LABEL } from '@/lib/brokers';
import { formatList, formatMoney } from '@/lib/format';
import { dayChange, marketWords } from '@/lib/homeSky';
import { aheadOfMarket, aheadSentence } from '@/lib/sky';
import type { ReadySky } from './useHomeSky';

const PAPER = '/portfolio';
const REAL = `${PAPER}?p=${ALL_REAL}`;
/** A link in a sentence of its own. On a phone it's as tall as a finger. */
export const textLink = 'inline-flex min-h-11 items-center text-fg underline underline-offset-4 xl:min-h-0';

/** What everything is worth together, and how it did. Beside the sky on a wide screen, above it otherwise. */
export function Yours({ sky }: { sky: ReadySky }) {
  const { kind, stars, day, noRate, markets, book, real: { reads, totals } } = sky;
  const paper = kind === 'paper' && book ? book : null;
  const currency = paper ? paper.account.currency : totals.base;
  const cash = paper ? Number(paper.cash) : 0;
  const total = paper ? paper.positions.reduce((sum, p) => sum + Number(p.market_value ?? p.cost_basis), cash) : totals.value;
  const atCost = paper?.positions.some((p) => p.market_value === null) ?? false;
  const change = noRate || total === null ? null : dayChange(day.counted, total);
  const start = paper ? Number(paper.account.starting_cash) : 0;
  const since = paper ? (atCost ? null : { label: 'Since you started', amount: (total ?? 0) - start, of: start })
    : totals.pnl !== null && totals.invested !== null ? { label: 'Since you bought', amount: totals.pnl, of: totals.invested } : null;
  // Without a rate the comparison is the headline, so this place says what is wrong.
  const beside = !noRate ? aheadSentence(aheadOfMarket(stars, markets), marketWords(markets), { held: stars.length, paper: paper !== null })
    : paper ? null : `An exchange rate is unavailable, so there’s no total in ${currency} right now.`;
  const brokers = [...new Set(reads.flatMap((r) => (r.data && r.account.broker ? BROKER_LABEL[r.account.broker] : [])))];

  return (
    <div className="flex flex-col gap-x-12 gap-y-4 md:flex-row md:items-end md:justify-between xl:flex-col xl:items-start">
      <div className="flex flex-col gap-1">
        <p className="mb-2 flex items-center gap-3 text-body-sm text-fg-2">
          <ModeBadge mode={paper ? 'paper' : 'real'} />{paper ? 'Simulated money' : formatList(brokers)}
        </p>
        <p className="text-silver text-figure md:text-[52px] md:leading-[58px]">
          {total === null ? <span className="text-h3 text-warn">Unavailable</span> : formatMoney(total, currency)}
        </p>
        {change && <p className="text-h4"><Change amount={change.amount} pct={change.pct} currency={currency} /> <span className="text-body-sm text-fg-2">{day.name ? `on ${day.name}` : 'today'}</span></p>}
        {!paper && totals.missing.length > 0 && <p className="text-body-sm text-warn">Doesn’t include {formatList(totals.missing)}</p>}
        {cash > 0 && <p className="text-body-sm text-fg-2">{formatMoney(cash, currency)} of it is cash</p>}
        {atCost && <p className="text-body-sm text-warn">Some holdings have no live price right now, so they count at cost.</p>}
      </div>
      <div className="flex flex-col gap-3 md:max-w-[17rem]">
        {beside && <p className="text-pretty text-body text-fg">{beside}</p>}
        {since && (
          <p className="text-body-sm text-fg-2">{since.label}<br />
            <Change amount={since.amount} pct={since.of ? (since.amount / since.of) * 100 : null} currency={currency} className="text-body" />
          </p>
        )}
      </div>
    </div>
  );
}

/** Beside the 12 companies: why these aren't your holdings, and what to do about it. */
export function NotYours({ sky }: { sky: ReadySky }) {
  const { reads, totals, reload } = sky.real;
  const empty = reads.filter((r) => r.data && !r.data.not_shown.length).map((r) => r.account.name);
  let words: ReactNode;
  if (!reads.length) {
    words = (
      <>
        <p className="text-body text-fg">Connect a broker and this sky shows what you own. Polaris only reads your account and can’t trade.</p>
        <ButtonLink href="/settings#brokers-h">Connect a broker</ButtonLink>
      </>
    );
  } else {
    words = (
      <>
        <BrokerNotices reads={reads} reload={reload} />
        {totals.notShown.length > 0 && <p className="text-body text-fg">Your broker lists {formatList(totals.notShown)}, which Polaris can’t read yet.</p>}
        {empty.length > 0 && <p className="text-body text-fg">{formatList(empty)} {empty.length === 1 ? 'shows' : 'show'} no holdings right now. When you own something, you see it here.</p>}
      </>
    );
  }
  return (
    <div className="flex max-w-sm flex-col items-start gap-3">
      <p className="pill text-fg-2">Not your holdings</p>
      {words}
    </div>
  );
}

/** What the stars without a name are, and where all of them are listed. */
export function More({ sky, unnamed }: { sky: ReadySky; unnamed: number }) {
  const them = sky.kind === 'paper' ? 'positions' : 'holdings';
  return (
    <p>
      {unnamed === 1 ? `The small star is one of your smaller ${them}` : `The ${unnamed} small stars are your smaller ${them}`}.{' '}
      <Link href={sky.kind === 'paper' ? PAPER : REAL} className={textLink}>See all {sky.stars.length} {them}</Link>
    </p>
  );
}

/** The paper portfolio is never part of a sky with real holdings or none, so this is the way to it. */
export function PaperLink({ sky }: { sky: ReadySky }) {
  if (sky.kind === 'paper' || !sky.book) return null;
  return (
    <p>
      {sky.book.positions.length ? 'Your paper portfolio is kept apart.' : 'You can also practise with paper money.'}{' '}
      <Link href={sky.kind === 'real' ? `${PAPER}?p=${sky.book.account.id}` : PAPER} className={textLink}>Open paper portfolio</Link>
    </p>
  );
}
