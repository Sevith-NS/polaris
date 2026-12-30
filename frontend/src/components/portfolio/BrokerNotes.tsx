import clsx from 'clsx';
import { Button } from '@/components/ui/Button';
import { DataChip, StaleNote } from '@/components/ui/States';
import { formatList, timeAgo } from '@/lib/format';
import { rateText, readStatus, type RealRead, type RealTotals } from '@/lib/real';
import { Reconnect } from './Reconnect';

type Read = RealRead & { loading: boolean; updatedAt: number | null };

/** What stands between someone and their live holdings, each with its way back: an ended session, a broker that can't be read, an old answer. */
export function BrokerNotices({ reads, reload, className }: { reads: Read[]; reload: () => void; className?: string }) {
  const ended = reads.filter((r) => readStatus(r) === 'needs_reconnect');
  const failed = reads.filter((r) => !r.data && readStatus(r) === 'error');
  const old = reads.filter((r) => r.data && r.error); // still on screen, from their last good read
  if (!ended.length && !failed.length && !old.length) return null;
  return (
    <div className={clsx('flex flex-col gap-3 text-body-sm', className)}>
      {ended.map((r) => (
        <div key={r.account.id} className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <p className="text-warn">Your {r.account.name} session has ended. Reconnect to see it{r.data ? ' up to date' : ''} again.</p>
          <Reconnect account={r.account} />
        </div>
      ))}
      {failed.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <p className="text-warn">{formatList(failed.map((r) => r.account.name))} couldn’t be read right now.</p>
          <Button variant="secondary" loading={failed.some((r) => r.loading)} onClick={reload}>Try again</Button>
        </div>
      )}
      {old.length > 0 && ended.length === 0 && (
        <StaleNote state={{
          data: old, error: old[0].error, loading: old.some((r) => r.loading), reload,
          updatedAt: Math.min(...old.flatMap((r) => r.updatedAt ?? [])),
        }} />
      )}
    </div>
  );
}

/** The exchange rates a total was converted with, and how old they are. */
export function RateChips({ totals: { base, value, rates } }: { totals: RealTotals }) {
  return value !== null && rates.map((r) => <DataChip key={r.currency}>{rateText(r, base)}</DataChip>);
}

/** Where the figures come from, and everything the total leaves out. */
export function RealFootnote({ totals: { base, leftOut, notShown, noRate, asOf } }: { totals: RealTotals }) {
  return (
    <>
      {asOf && `Read live from your broker ${timeAgo(asOf)}. `}Polaris stores none of it.
      {noRate && ` An exchange rate is unavailable, so there’s no total in ${base} right now.`}
      {leftOut.length > 0 && ` ${formatList(leftOut)} ${leftOut.length === 1 ? 'has' : 'have'} no price right now, so the total leaves ${leftOut.length === 1 ? 'it' : 'them'} out.`}
      {notShown.length > 0 && ` Your broker also lists ${formatList(notShown)}, which Polaris can’t read yet.`}
    </>
  );
}
