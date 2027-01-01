import { Price } from '@/components/ui/Price';
import { DataChip } from '@/components/ui/States';
import { priceTime } from '@/lib/instrument';
import type { Quote } from '@/types/api';

/** A watchlist row's last price. `failed` means the quotes couldn't be had, so a missing one isn't on its way. */
export function PriceCell({ q, failed }: { q?: Quote; failed: boolean }) {
  if (q?.regularMarketPrice != null) {
    return (
      <span className="flex flex-col items-end gap-1">
        <Price value={q.regularMarketPrice} currency={q.currency ?? null} className={q.stale ? 'text-warn' : undefined} />
        {q.stale && <DataChip stale>{priceTime(q) ? `From ${priceTime(q)}` : 'Old price'}</DataChip>}
      </span>
    );
  }
  return q || failed ? <span className="text-fg-3">Unavailable</span>
    : <span className="skeleton ml-auto block h-3 w-16" aria-label="Loading" />;
}
