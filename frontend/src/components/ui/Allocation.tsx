import clsx from 'clsx';
import { formatMoney, formatShare } from '@/lib/format';

// Greys only: colour would say something about the parts, and size is all there is to say (DESIGN.md §2.2).
const SHADES = ['bg-white/[0.92]', 'bg-white/[0.68]', 'bg-white/50', 'bg-white/[0.36]', 'bg-white/25', 'bg-white/[0.16]'];
const NO_SHADE = 'border border-dashed border-white/40';

/**
 * What a whole is made of: one stacked bar, and a table that names each part in
 * the same order. The table says everything, so the bar is hidden from screen readers.
 */
export function Allocation({ parts, currency, caption, unknown }: {
  parts: { name: string; value: number; share: number; note?: string }[];
  currency: string;
  caption: string;
  /** The part that isn't one, drawn as an outline. */
  unknown?: string;
}) {
  const shade = (name: string, i: number) => (name === unknown ? NO_SHADE : SHADES[Math.min(i, SHADES.length - 1)]);
  return (
    <div className="flex flex-col gap-5">
      <div aria-hidden="true" className="flex h-9 gap-0.5 overflow-hidden rounded-md">
        {parts.map((p, i) => (
          <span key={p.name} style={{ flexGrow: p.value }} className={clsx('min-w-1 basis-0 transition-[flex-grow] duration-base', shade(p.name, i))} />
        ))}
      </div>
      <table className="w-full text-table">
        <caption className="sr-only">{caption}</caption>
        <thead className="sr-only">
          <tr><th scope="col">Part</th><th scope="col">Value in {currency}</th><th scope="col">Share</th></tr>
        </thead>
        <tbody>
          {parts.map((p, i) => (
            <tr key={p.name} className="border-b border-white/[0.07] last:border-0">
              <th scope="row" className="w-full max-w-0 py-2.5 pr-3 text-left font-normal">
                <span className="flex items-center gap-3">
                  <span aria-hidden="true" className={clsx('h-3 w-3 shrink-0 rounded-[3px]', shade(p.name, i))} />
                  <span className="flex min-w-0 flex-wrap items-baseline gap-x-3">
                    <span className="truncate text-body-sm text-fg">{p.name}</span>
                    {p.note && <span className="text-caption text-fg-3">{p.note}</span>}
                  </span>
                </span>
              </th>
              <td className="whitespace-nowrap py-2.5 text-right tabular text-fg-2">{formatMoney(p.value, currency, 0)}</td>
              <td className="w-20 whitespace-nowrap py-2.5 pl-4 text-right text-body-sm font-medium tabular text-fg">
                {p.share > 0 && p.share < 0.05 ? 'Under 0.1%' : formatShare(p.share)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
