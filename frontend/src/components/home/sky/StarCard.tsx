import { ButtonLink } from '@/components/ui/Button';
import { Change } from '@/components/ui/Change';
import { formatDateTime, formatMoney, formatNumber } from '@/lib/format';
import type { HomeStar } from '@/lib/homeSky';
import { sectorsOf } from '@/lib/sky';

/** What opens from a star: its numbers, and the way to everything else about it. */
export function StarCard({ star, day, yours, total, currency }: {
  star: HomeStar;
  /** The day its move belongs to, as the page calls it. */
  day: string;
  /** Someone's own holding, as opposed to one of the companies on a first visit. */
  yours: boolean;
  /** What everything together is worth, in `currency`. Null when that isn't known. */
  total: number | null;
  currency: string;
}) {
  const { label } = sectorsOf([star])[0];
  const share = yours && total && star.value ? `${formatNumber((star.value / total) * 100, 0)}% of your holdings` : null;
  const price = formatMoney(star.price, star.currency);
  const facts: [string, React.ReactNode][] = [
    ['Last price', star.old ? <span key="price" className="text-warn">{price}</span> : price],
    ...(star.old && star.asOf ? [['As of', <span key="as-of" className="text-warn">{formatDateTime(star.asOf)}</span>] as [string, React.ReactNode]] : []),
    [day, <Change key="day" pct={star.move} amount={yours ? star.gain ?? undefined : undefined} currency={currency} />],
  ];
  if (yours) {
    if (star.since !== null) facts.push(['Since you bought', <Change key="since" pct={star.since} />]);
    facts.push(['Worth now', star.value ? formatMoney(star.value, currency, 0) : <span key="worth" className="text-warn">Unavailable</span>]);
  }
  return (
    <div className="flex flex-col gap-3">
      <div>
        <p className="text-h4 font-medium">{star.name}</p>
        {(label || share) && <p className="text-caption text-fg-2">{[label, share].filter(Boolean).join(', ')}</p>}
      </div>
      <dl className="flex flex-col divide-y divide-white/[0.07] text-body-sm">
        {facts.map(([name, value]) => (
          <div key={name} className="flex items-center justify-between gap-6 py-1.5"><dt className="text-fg-2">{name}</dt><dd className="tabular">{value}</dd></div>
        ))}
      </dl>
      <ButtonLink href={`/s/${encodeURIComponent(star.symbol)}`} variant="secondary"><span className="min-w-0 truncate">Open {star.name}</span></ButtonLink>
    </div>
  );
}
