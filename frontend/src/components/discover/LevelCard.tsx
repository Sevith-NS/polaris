import Link from 'next/link';
import { formatMoney, formatNumber } from '@/lib/format';
import type { LevelRow } from '../../types/discover';
import { TrendLine } from './TrendLine';

/**
 * One stock sitting at a respected level. The distance to the level is the
 * reason the card exists, so it is the largest number.
 */

const SIDE = { resistance: 'Resistance', support: 'Support' } as const;

const chip = 'rounded border border-white/15 px-1.5 text-caption text-fg-2';

export default function LevelCard({ row }: { row: LevelRow }) {
  // Positive distance means the level is above the price.
  const where = row.distance_pct >= 0 ? 'above' : 'below';

  return (
    <Link href={`/s/${encodeURIComponent(row.symbol)}`}
          className="well flex h-full flex-col gap-3 rounded-2xl p-4 hover:ring-1 hover:ring-white/25">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="ticker truncate">{row.symbol}</p>
          <p className="truncate text-caption text-fg-3">{row.name}</p>
        </div>
        <div className="flex shrink-0 flex-col items-end">
          <span className="text-body-sm tabular">{formatMoney(row.price, row.currency)}</span>
          <span className="text-caption text-fg-3">Price</span>
        </div>
      </div>

      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="text-h3 font-medium tabular">{formatNumber(Math.abs(row.distance_pct), 1)}%</p>
          <p className="text-caption text-fg-2">
            <span className="text-fg">{SIDE[row.side]}</span> {where} the price, at <span className="tabular text-fg">{formatMoney(row.level, row.currency)}</span>
          </p>
        </div>
        <div className="flex w-24 shrink-0 flex-col items-end text-right">
          <span className="text-body-sm tabular">{formatNumber(row.distance_sigmas, 1)}</span>
          <span className="text-caption text-fg-3">typical daily moves away</span>
        </div>
      </div>

      <TrendLine closes={row.spark} />

      <div className="flex flex-wrap items-center gap-1.5">
        <span className={chip}>{row.confluence ? 'Daily and weekly' : row.timeframe === 'daily' ? 'Daily' : 'Weekly'}</span>
        <span className={`${chip} tabular`}>{row.touches} touches</span>
        {row.flipped && <span className={chip}>Was support and resistance</span>}
      </div>

      <p className="text-caption text-fg-3">Last touched {row.last_touch_label}</p>

      <div className="mt-auto flex items-center gap-2 border-t border-white/10 pt-2">
        <span className="text-caption text-fg-3">Level quality</span>
        {/* The bar repeats the number beside it; it is never the only read. */}
        <span aria-hidden="true" className="h-1 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
          <span className="block h-full bg-fg-2/70" style={{ width: `${Math.max(0, Math.min(100, row.score))}%` }} />
        </span>
        <span className="text-caption tabular text-fg-2">{formatNumber(row.score, 0)}</span>
      </div>
    </Link>
  );
}
