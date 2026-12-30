'use client';

import clsx from 'clsx';
import { useRef, useState } from 'react';
import { tenth } from '@/lib/learn/draw';
import { amount, barText, YEARS, yearWords } from '@/lib/learn/india-flows';
import { LabPanel, Slider, useWidth } from '../../parts';

const PER = 19; // pixels for ₹1 lakh crore
const ZERO = 128; // the line between money in, above, and money out, below
const LINE = 200; // the line of years
const SOLID = 'fill-fg stroke-fg';
const HOLLOW = 'fill-white/10 stroke-fg';

/** Five years of buying and selling, Indian mutual funds next to foreign investors. */
export function OtherSide() {
  const [year, setYear] = useState(YEARS.length - 1);
  const box = useRef<HTMLDivElement>(null);
  const width = useWidth(box, 734);
  const small = width < 480;
  const wide = small ? 24 : 40; // one bar
  const gap = small ? 4 : 8;
  const each = width / YEARS.length;
  const x = (i: number) => tenth((i + 0.5) * each);
  const now = YEARS[year];

  return (
    <LabPanel title="Who’s on the other side"
              intro="For every share sold, somebody buys. Pick one of India’s financial years, which run from April to March."
              result={amount(now.funds)} detail={yearWords(now)}>
      <div ref={box} className="relative select-none" style={{ height: LINE + 34 }}>
        <div className="absolute inset-x-0 top-0 cursor-pointer" style={{ height: LINE - 22 }}
             onClick={(e) => setYear(Math.min(YEARS.length - 1, Math.floor((e.clientX - e.currentTarget.getBoundingClientRect().left) / each)))} />
        <svg width={width} height={LINE + 34} aria-hidden="true" className="tabular pointer-events-none absolute inset-0 overflow-visible">
          {YEARS.map((y, i) => [
            { crore: y.funds, left: x(i) - gap / 2 - wide, look: SOLID },
            { crore: y.foreign, left: x(i) + gap / 2, look: HOLLOW },
          ].map(({ crore, left, look }) => {
            const tall = tenth((Math.abs(crore) / 100_000) * PER);
            const top = crore > 0 ? tenth(ZERO - tall) : ZERO;
            return (
              <g key={`${y.name} ${look}`}>
                <rect x={left + 0.5} y={top} width={wide - 1} height={tall} rx={2} className={clsx('motion-safe:transition-opacity motion-safe:duration-base', look, i !== year && 'opacity-40')} />
                <text x={left + wide / 2} y={crore > 0 ? top - 7 : top + tall + 16} textAnchor="middle" className={clsx('text-caption', i === year ? 'fill-fg' : 'fill-fg-3')}>
                  {barText(crore, small ? 1 : 2)}
                </text>
              </g>
            );
          }))}
          <path d={`M0 ${ZERO}H${width}`} className="stroke-white/40" />
          <path d={`M0 ${LINE}H${width}`} className="stroke-white/20" />
          <rect x={0.5} y={2.5} width={10} height={10} rx={2} className={SOLID} />
          <text x={18} y={12} className="fill-fg-2 text-caption">Indian mutual funds</text>
          <rect x={0.5} y={22.5} width={10} height={10} rx={2} className={HOLLOW} />
          <text x={18} y={32} className="fill-fg-2 text-caption">Foreign investors</text>
        </svg>
        <Slider min={0} max={YEARS.length - 1} value={year} aria-label="Financial year" aria-valuetext={now.name} onChange={(e) => setYear(Number(e.target.value))}
                className="absolute" style={{ left: x(0) - 11, top: LINE - 22, width: x(YEARS.length - 1) - x(0) + 22 }} />
        {YEARS.map((y, i) => (
          <span key={y.name} aria-hidden="true" style={{ left: x(i), top: LINE + 17 }}
                className={clsx('tabular pointer-events-none absolute -translate-x-1/2 whitespace-nowrap text-caption', i === year ? 'text-fg' : 'text-fg-3')}>{y.name}</span>
        ))}
      </div>
      <p className="mt-3 text-caption text-fg-3">
        In ₹ lakh crore, bought minus sold. Mutual funds’ numbers are for stock exchanges only. Other Indian buyers aren’t shown.
      </p>
    </LabPanel>
  );
}
