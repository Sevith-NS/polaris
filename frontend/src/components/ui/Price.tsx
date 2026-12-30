'use client';

import { useState } from 'react';
import { formatMoney, toNumber } from '@/lib/format';

/**
 * A price that can change while it's on screen. New digits flash green or red
 * and fade back (DESIGN.md §6.2), so the eye finds what moved. The first price
 * never flashes. `announce` reads a new price out, for one price on a page.
 */
export function Price({ value, currency, announce = false, className }: {
  value: number | string | null | undefined; currency: string | null; announce?: boolean; className?: string;
}) {
  const now = toNumber(value);
  const [seen, setSeen] = useState({ price: now, tick: undefined as 'up' | 'down' | undefined, turn: 0 });
  if (now !== seen.price) {
    const tick = now === null || seen.price === null ? undefined : now > seen.price ? 'up' as const : 'down' as const;
    setSeen({ price: now, tick, turn: seen.turn + 1 });
  }
  return (
    <span aria-live={announce ? 'polite' : undefined} className={className}>
      {/* A new key starts the flash again when two changes in a row go the same way. */}
      <span key={seen.turn} data-tick={seen.tick}>{formatMoney(now, currency)}</span>
    </span>
  );
}
