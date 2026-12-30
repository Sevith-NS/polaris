import Link from 'next/link';
import type { ReactNode } from 'react';
import { Change } from '@/components/ui/Change';
import { Skeleton } from '@/components/ui/States';

/** A link beside a panel's title: a finger's height to press, without making the heading row taller. */
export const asideLink = '-my-3 inline-flex min-h-11 items-center text-body-sm text-fg-2 underline-offset-4 hover:text-fg hover:underline';

export const rowList = 'divide-y divide-white/[0.07]';

/** One line in a Home panel: what it is, its last price, and the day's change. */
export function TodayRow({ href, name, value, pct }: { href: string; name: string; value: ReactNode; pct?: number | null }) {
  return (
    <li>
      <Link href={href} className="-mx-2 flex min-h-11 items-center gap-4 rounded-lg px-2 text-body-sm hover:bg-white/[0.04]">
        <span className="min-w-0 flex-1 truncate font-medium">{name}</span>
        <span className="tabular text-fg-2">{value}</span>
        {pct !== undefined && <Change pct={pct} className="w-20 justify-end" />}
      </Link>
    </li>
  );
}

/** Lines of the same height while the numbers load. */
export function LoadingRows({ rows, label }: { rows: number; label: string }) {
  return (
    <div role="status">
      <span className="sr-only">{label}</span>
      <ul aria-hidden="true" className={rowList}>
        {Array.from({ length: rows }, (_, i) => (
          <li key={i} className="flex min-h-11 items-center justify-between gap-4"><Skeleton className="h-4 w-28" /><Skeleton className="h-4 w-32" /></li>
        ))}
      </ul>
    </div>
  );
}
