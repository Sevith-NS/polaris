'use client';

import clsx from 'clsx';
import { useRef } from 'react';
import { Segmented } from '@/components/ui/Segmented';
import { clamp, poleStar, tenth } from '@/lib/learn/draw';
import { inStep, marketWords, moneyWords, MONTHS, nearest, says, tally, type View } from '@/lib/learn/india-flows';
import { MyStar, Slider, SmallStar, useDrag, useWidth } from '../../parts';

const TALL = 312; // the sky, from the best month to the worst
const PER = 11.8; // pixels for 1%
const LAKH = 100_000; // crore
const EDGE = 20; // room for your star at both ends of the line of months
const LAST = MONTHS.length - 1;
const EASE = 'motion-safe:duration-[250ms] motion-safe:ease-standard';
const VIEWS: { id: View; label: string }[] = [{ id: 'same', label: 'Same month' }, { id: 'after', label: 'The month after' }];
/** Months worth finding, and the side of the star where the name has room in both views. */
const NAMED: Record<string, string> = {
  'March 2026': 'left-6 -top-2',
  'April 2026': 'left-0 top-[22px] -translate-x-1/2',
  'December 2023': 'left-0 -top-[38px] -translate-x-1/2',
};

/** Every month as a star: money across, prices up and down. Yours moves along the line of months and lights one up. */
export function Sky({ month, view, onMonth, onView }: { month: number; view: View; onMonth: (i: number) => void; onView: (v: View) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const slider = useRef<HTMLInputElement>(null);
  const width = useWidth(box, 1112);
  const wide = width >= 1000;
  const small = width < 600;
  const later = view === 'after';

  // On a wide screen the count sits right of the last star, so the two halves are nearly equal there.
  const [out, into] = wide ? [1.25 * LAKH, 1.4 * LAKH] : [1.23 * LAKH, 0.86 * LAKH];
  const x = (money: number) => tenth(8 + ((money + out) / (out + into)) * (width - 16));
  const y = (move: number) => tenth(TALL / 2 - move * PER);
  const stars = MONTHS.map((m) => ({ x: x(m.money), y: y(m[view]) }));
  const mark = wide ? LAKH : LAKH / 2;

  const now = MONTHS[month];
  const line = small ? 430 : 410;
  const when = (i: number) => tenth(EDGE + (i / LAST) * (width - 2 * EDGE));
  const me = { x: when(month), y: line };
  // The words lean away from the edges, so they stay over your star and never leave the picture.
  const share = tenth((100 * month) / LAST);
  const over = { left: `${share}%`, transform: `translateX(-${share}%)` };
  const words = small ? [moneyWords(now), marketWords(now, view)] : [`${moneyWords(now)} ${marketWords(now, view)}`];

  const focus = () => slider.current?.focus({ preventScroll: true });
  const along = useDrag(box, (at) => onMonth(Math.round(clamp((at.x - EDGE) / (width - 2 * EDGE), 0, 1) * LAST)), focus);
  const sky = useDrag(box, (at) => onMonth(nearest(at, stars)), focus);

  return (
    <section aria-label="Foreign money and prices, month by month" className="relative">
      <div className={wide ? 'absolute right-0 top-0 z-10 w-[15.25rem]' : 'mb-6 flex flex-wrap items-center gap-x-8 gap-y-4'}>
        <Segmented label="Which month of prices" options={VIEWS} value={view} onChange={onView} />
        <div aria-live="polite" className={wide ? 'mt-5' : 'min-w-0 flex-1 basis-60'}>
          <p className="tabular text-h2 font-light tracking-[-0.02em]">{tally(view)} of {MONTHS.length}</p>
          <p className="mt-1 text-balance text-body-sm text-fg-2">
            {later ? 'months when prices followed the money. A coin toss does as well.' : 'months when money and prices went the same way. Those stars are bright.'}
          </p>
        </div>
      </div>

      <div ref={box} className="relative select-none" style={{ height: line + 44 }}>
        {/* A mouse can sweep the sky. A tap picks one star, so a finger still scrolls the page. */}
        <div className="absolute inset-x-0 top-0 cursor-pointer" style={{ height: TALL }} {...sky.sky}
             onClick={(e) => {
               const r = e.currentTarget.getBoundingClientRect();
               onMonth(nearest({ x: e.clientX - r.left, y: e.clientY - r.top }, stars));
             }} />
        <svg width={width} height={line + 44} aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-visible">
          <defs>
            <radialGradient id="flows-lean" gradientUnits="userSpaceOnUse" cx={0} cy={0} r={1}
                            gradientTransform={`translate(${x(0)} ${y(0)}) scale(${tenth(width - x(0))} ${TALL / 2})`}>
              <stop stopColor="white" stopOpacity={0.18} />
              <stop offset={0.5} stopColor="white" stopOpacity={0.08} />
              <stop offset={1} stopColor="white" stopOpacity={0} />
            </radialGradient>
          </defs>
          {/* The two quarters where money and prices went the same way. */}
          <path d={`M${x(0)} 0H${width}V${y(0)}H0V${TALL}H${x(0)}Z`} fill="url(#flows-lean)" />
          <path d={`M0 ${y(0)}H${width}M${x(0)} ${y(12)}V${y(-12)}M0 ${line}H${width}`} fill="none" className="stroke-white/25" />
          <g textAnchor="middle" className="fill-fg-3 text-caption">
            <text x={x(0)} y={y(12) - 5}>{later ? 'Up 12% the month after' : 'Market up 12%'}</text>
            <text x={x(0)} y={y(-12) + 14}>{later ? 'Down 12% the month after' : 'Market down 12%'}</text>
            {small ? (
              <>
                <text x={0} y={y(0) + 20} textAnchor="start">Money out</text>
                <text x={width} y={y(0) + 20} textAnchor="end">Money in</text>
              </>
            ) : (
              <>
                <path d={`M${x(-LAKH)} ${y(0) - 4}v8M${x(mark)} ${y(0) - 4}v8`} className="stroke-white/25" />
                <text x={x(-LAKH)} y={y(0) + 20}>₹1 lakh crore out</text>
                <text x={x(mark)} y={y(0) + 20}>{wide ? '₹1 lakh crore in' : '₹50,000 crore in'}</text>
              </>
            )}
          </g>
        </svg>

        <div aria-hidden="true" className="pointer-events-none">
          {MONTHS.map((m, i) => (
            <div key={m.name} className={clsx('absolute motion-safe:transition-transform', EASE)}
                 style={{ left: stars[i].x, top: y(m.same), transform: `translateY(${tenth(stars[i].y - y(m.same))}px)` }}>
              {i === month ? (
                <>
                  <span className="sky-glow absolute -left-12 -top-12 h-24 w-24 text-fg" />
                  <svg width={1} height={1} className="absolute left-0 top-0 overflow-visible fill-fg"><path d={poleStar(16)} /><circle r={5.5} /></svg>
                </>
              ) : (
                <span className={clsx('absolute motion-safe:transition-opacity', EASE, !inStep(m, view) && 'opacity-45')}><SmallStar x={0} y={0} size={8} /></span>
              )}
              {NAMED[m.name] && (
                <span className={clsx('absolute whitespace-nowrap text-caption', NAMED[m.name], i === month ? 'text-fg' : 'text-fg-2')}>{m.name.replace(/^(\w{3})\w*/, '$1')}</span>
              )}
            </div>
          ))}
        </div>

        {/* Your star is this slider's handle, so its own handle is see-through. */}
        <Slider ref={slider} min={0} max={LAST} value={month} aria-label="Month" aria-valuetext={says(month, view)} onChange={(e) => onMonth(Number(e.target.value))}
                className="absolute [&::-moz-range-thumb]:!bg-transparent [&::-webkit-slider-thumb]:!bg-transparent"
                style={{ left: EDGE - 11, top: line - 22, width: width - 2 * EDGE + 22 }} />
        <div aria-hidden="true" className="tabular pointer-events-none absolute inset-x-0 text-caption text-fg-3" style={{ top: line + 28 }}>
          {MONTHS.map((m, i) => m.name.startsWith('January') && (
            <span key={m.name} className="absolute -translate-x-1/2" style={{ left: when(i) }}>{m.name.slice(-4)}</span>
          ))}
          {width > 800 && (
            <>
              <span className="absolute left-0">{MONTHS[0].name}</span>
              <span className="absolute right-0">{MONTHS[LAST].name}</span>
            </>
          )}
        </div>
        <MyStar {...me} {...along.star(me)} />
        <div data-testid="my-words" className="tabular pointer-events-none">
          <p className="absolute whitespace-nowrap text-h4 font-medium" style={{ ...over, top: TALL + 14 }}>{now.name}</p>
          {words.map((text, i) => (
            <p key={i} className="absolute whitespace-nowrap text-body-sm text-fg-2" style={{ ...over, top: TALL + 42 + i * 20 }}>{text}</p>
          ))}
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-x-10 gap-y-2 text-caption md:flex-row md:justify-between">
        <p className="shrink-0 text-body-sm text-fg-2">Drag the star to any month, or press a small one</p>
        <p className="max-w-[40rem] text-fg-3">
          A crore is 10 million, and a lakh crore is 1 trillion. The market is the value of every share listed on the BSE exchange at month end. It counts
          small companies and new listings, so it won’t match the index in the news.
        </p>
      </div>
    </section>
  );
}
