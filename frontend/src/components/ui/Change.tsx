import clsx from 'clsx';
import { direction, formatPct, formatSignedMoney, toNumber, UNAVAILABLE } from '@/lib/format';

/**
 * A change readout. Direction is carried three ways (sign, arrow, colour), so
 * it never depends on telling green from red. Screen readers hear it as a word.
 */
export function Change({ pct, amount, currency, digits, chip = false, className }: {
  pct?: number | string | null;
  amount?: number | string | null;
  currency?: string | null;
  /** Decimals for the amount, or for the percentage when it stands alone. 2 otherwise. */
  digits?: number;
  chip?: boolean;
  className?: string;
}) {
  const alone = amount === undefined || amount === null;
  const dir = direction(pct ?? amount, alone ? digits : undefined);
  const arrow = dir === 'up' ? '▲' : dir === 'down' ? '▼' : '';
  const parts = [
    alone ? null : formatSignedMoney(amount, currency, digits),
    pct !== undefined && pct !== null ? (alone ? formatPct(pct, digits) : `(${formatPct(pct)})`) : null,
  ].filter(Boolean);
  const known = toNumber(pct ?? amount) !== null;

  return (
    <span
      className={clsx(
        'relative inline-flex items-center gap-1 tabular whitespace-nowrap',
        dir === 'up' && 'text-up', dir === 'down' && 'text-down', dir === 'flat' && 'text-fg-2',
        chip && 'rounded-sm px-1.5 py-0.5 text-table',
        chip && dir === 'up' && 'bg-up/[0.12]', chip && dir === 'down' && 'bg-down/[0.12]',
        chip && dir === 'flat' && 'bg-white/[0.06]',
        className,
      )}
    >
      {arrow && <span aria-hidden="true" className="text-[0.75em]">{arrow}</span>}
      {arrow && <span className="sr-only">{dir === 'up' ? 'Up' : 'Down'}</span>}
      <span>{known ? parts.join(' ') : UNAVAILABLE}</span>
    </span>
  );
}
