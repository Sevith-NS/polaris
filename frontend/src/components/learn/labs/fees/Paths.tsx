'use client';

import { useRef } from 'react';
import { clamp, linePath, type XY } from '@/lib/learn/draw';
import { afterFees, FEES, MOST_GROWTH, MOST_YEARS, picture, PUT_IN, SAID, specks, words, worth, type Fee } from '@/lib/learn/fees';
import { formatMoney } from '@/lib/format';
import { Segmented } from '@/components/ui/Segmented';
import { MyStar, Slider, SmallStar, useDrag, useWidth } from '../../parts';
import { Specks } from './Specks';

export type Choice = { growth: number; fee: Fee; years: number };

/** Your money with and without fees. Your star rides the lower line, and the gap between the two is what fees cost you. */
export function Paths({ growth, fee, years, onChange }: Choice & { onChange: (next: Partial<Choice>) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const slider = useRef<HTMLInputElement>(null);
  const p = picture(useWidth(box, 1112), growth, fee, years);
  const w = words(growth, fee, years);
  const mine = afterFees(growth, fee);
  const points = (percent: number, to: number): XY[] => Array.from({ length: 61 }, (_, i) => ({ x: p.x((i / 60) * to), y: p.y(worth(percent, (i / 60) * to)) }));
  const between = (to: number) => `${linePath([...points(growth, to), ...points(mine, to).reverse()])}Z`;
  const dust = (from: number, to: number) => specks(p.right, p.base, (x, y) => {
    const year = p.yearAt(x);
    return year >= from && year < to && y > p.y(worth(growth, year)) + 2 && y < p.y(worth(mine, year)) - 2;
  });

  // The arrow keys carry on from where you let go.
  const drag = useDrag(box, (at) => onChange({ years: clamp(Math.round(p.yearAt(at.x)), 1, MOST_YEARS) }), () => slider.current?.focus({ preventScroll: true }));

  return (
    <section aria-label="Your money with and without fees">
      <div ref={box} className="relative select-none" style={{ height: p.foot }}>
        <div className="absolute inset-0 cursor-ew-resize" {...drag.sky} />
        <svg width={p.right + 62} height={p.foot} aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-visible">
          {p.ticks.map((t) => (
            <g key={t}>
              <path d={`M${p.right + 8} ${p.y(t)}h8`} className="stroke-white/30" />
              <text x={p.right + 24} y={p.y(t) + 4} className="tabular fill-fg-3 text-caption">{formatMoney(t, 'USD', 0)}</text>
            </g>
          ))}
          <path d={`M0 ${p.base}H${p.right}`} className="stroke-white/30" />
          {p.ticks.includes(PUT_IN) && <path d={`M0 ${p.y(PUT_IN)}H${p.right}`} className="stroke-white/[0.12]" />}
          {/* The years you haven't reached yet stay faint. */}
          <g opacity={0.3}>
            <path d={between(MOST_YEARS)} className="fill-white/[0.08]" />
            <Specks paths={dust(years, MOST_YEARS)} />
            <path d={linePath(points(growth, MOST_YEARS))} fill="none" className="stroke-white" />
            <path d={linePath(points(mine, MOST_YEARS))} fill="none" className="stroke-white" />
          </g>
          <path d={between(years)} className="fill-white/[0.05]" />
          <Specks paths={dust(0, years)} />
          <path d={linePath(points(growth, years))} fill="none" strokeWidth={1.25} className="stroke-white/70" />
          <path d={linePath(points(mine, years))} fill="none" strokeWidth={2.25} className="stroke-fg" />
          <path d={`M${p.ring.x} ${p.said.beside ? p.said.top + 6 : p.said.bottom + 6}V${p.foot}`} className="stroke-white/30" />
          <path d={`M${p.ring.x} ${p.ring.y}V${p.star.y}`} strokeWidth={1.5} className="stroke-white/90" />
          <circle cx={p.ring.x} cy={p.ring.y} r={4.5} strokeWidth={1.5} className="fill-ink-0 stroke-fg" />
          <path d={Array.from({ length: MOST_YEARS }, (_, i) => `M${p.x(i + 1)} ${p.foot}h.01`).join('')} strokeWidth={2.5} strokeLinecap="round" className="stroke-white/40" />
        </svg>

        <div aria-live="polite" className="pointer-events-none absolute left-0 top-0">
          <p className={p.small ? 'tabular text-h2 font-light tracking-[-0.02em]' : 'tabular text-figure font-light'}>{w.big}</p>
          <p className={p.small ? 'tabular text-balance text-body font-light text-fg-2' : 'tabular text-h4 font-light text-fg-2'}>{w.rest}</p>
          <p className="mt-1 text-caption text-fg-3">That’s the gap between the lines</p>
        </div>

        <SmallStar x={0} y={p.y(PUT_IN)} />
        {p.note.shown && <p className="pointer-events-none absolute left-0 text-caption text-fg-2" style={{ top: p.note.top }}>You put in {formatMoney(PUT_IN, 'USD', 0)}</p>}
        <div data-testid="my-words" className={`pointer-events-none absolute ${p.said.beside ? 'text-right' : ''}`} style={{ left: p.said.left, top: p.said.top, width: SAID.width }}>
          <span className="tabular block text-h4 font-medium">{w.label}</span>
          <span className="tabular block text-body-sm text-fg-2">{w.other}</span>
        </div>
        <MyStar {...p.star} {...drag.star(p.star)} />
      </div>

      {/* The slider is the scale of years: its handle stays under your star. */}
      <Slider ref={slider} min={1} max={MOST_YEARS} value={years} aria-label="How many years you stay in"
              aria-valuetext={`${w.label}. ${w.other}`} onChange={(e) => onChange({ years: Number(e.target.value) })}
              className="relative -mt-[22px]" style={{ marginLeft: p.x(1) - 11, width: p.right - p.x(1) + 22 }} />
      <div aria-hidden="true" className="relative h-4">
        {Array.from({ length: 7 }, (_, i) => i * 5).map((n) => {
          // On a phone only the last number says what it counts, and it still sits under its own dot.
          const last = p.small && n === MOST_YEARS;
          return (
            <span key={n} className={`tabular absolute whitespace-nowrap text-caption text-fg-3 ${n && !last ? '-translate-x-1/2' : ''}`} style={{ left: last ? p.right - 7 : p.x(n) }}>
              {n === 0 ? 'Start' : p.small && !last ? n : `${n} years`}
            </span>
          );
        })}
      </div>

      <div className="mt-6 grid gap-x-10 gap-y-5 md:grid-cols-[17.5rem_minmax(0,1fr)] xl:grid-cols-[17.5rem_auto_minmax(0,1fr)]">
        <div>
          <p className="flex justify-between text-body-sm"><label htmlFor="fees-growth" className="text-fg-2">The fund makes, before fees</label><span className="tabular">{growth}% a year</span></p>
          <Slider id="fees-growth" track min={0} max={MOST_GROWTH} value={growth} aria-valuetext={`${growth}% a year`} onChange={(e) => onChange({ growth: Number(e.target.value) })} className="w-full" />
        </div>
        <div>
          <p className="mb-2 text-body-sm text-fg-2">The fund takes</p>
          <Segmented label="What the fund takes" options={FEES.map(({ id, label }) => ({ id, label }))} value={fee.id} onChange={(id) => onChange({ fee: FEES.find((f) => f.id === id) })} />
        </div>
        <p className="text-pretty text-caption text-fg-3 md:col-span-2 xl:col-span-1">
          A made-up fund that grows by the same percent every year, which no real fund does. Tax is left out, and so is the minimum gain some funds
          must pass before they take a cut.
        </p>
      </div>
    </section>
  );
}
