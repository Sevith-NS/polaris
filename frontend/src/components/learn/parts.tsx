'use client';

import clsx from 'clsx';
import { useEffect, useRef, type ComponentProps, type CSSProperties, type PointerEvent, type ReactNode, type Ref, type RefObject } from 'react';
import { DUST, poleStar, type XY } from '@/lib/learn/draw';

/*
 * What the lessons' pictures share: your star and how it's dragged, the quiet
 * stars around it, the slider, the glass panel and the three notes below.
 */

/** The lessons are drawn on the server first, so pass the width at 1440 as its second argument. */
export { useWidth } from '@/lib/browser';

/**
 * Dragging inside a picture. `onMove` gets the place under the mouse or finger, from the top left of `box`.
 * Spread `sky` on a layer that fills the picture and `star(place)` on the star drawn at that place.
 */
export function useDrag(box: RefObject<HTMLElement | null>, onMove: (at: XY) => void, onTake?: () => void) {
  const grab = useRef<XY | null>(null);
  const place = (e: PointerEvent): XY => {
    const r = box.current?.getBoundingClientRect();
    return { x: e.clientX - (r?.left ?? 0), y: e.clientY - (r?.top ?? 0) };
  };
  const take = (e: PointerEvent<HTMLElement>, off: XY) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    grab.current = off;
    onTake?.();
    const p = place(e);
    onMove({ x: p.x - off.x, y: p.y - off.y });
  };
  const follow = {
    onPointerMove: (e: PointerEvent<HTMLElement>) => {
      if (!grab.current) return;
      const p = place(e);
      onMove({ x: p.x - grab.current.x, y: p.y - grab.current.y });
    },
    onPointerUp: () => { grab.current = null; },
    onPointerCancel: () => { grab.current = null; },
  };
  return {
    /** A mouse can press anywhere in the sky. A finger has to take the star, so the page still scrolls. */
    sky: { ...follow, onPointerDown: (e: PointerEvent<HTMLElement>) => { if (e.pointerType === 'mouse') take(e, { x: 0, y: 0 }); } },
    star: (from: XY) => ({ ...follow, onPointerDown: (e: PointerEvent<HTMLElement>) => { const p = place(e); take(e, { x: p.x - from.x, y: p.y - from.y }); } }),
  };
}

/** The star you move, with its glow. Pass it `{...drag.star(place)}`. A slider must do the same job for the keyboard. */
export function MyStar({ x, y, className, ...rest }: XY & ComponentProps<'div'>) {
  return (
    <>
      <span aria-hidden="true" className="sky-glow absolute text-fg" style={{ width: 132, height: 132, left: x - 66, top: y - 66 }} />
      <div data-testid="my-star" aria-hidden="true" {...rest}
           className={clsx('absolute grid h-14 w-14 cursor-grab touch-none place-items-center active:cursor-grabbing', className)} style={{ left: x - 28, top: y - 28 }}>
        <svg width={56} height={56} viewBox="-28 -28 56 56" className="overflow-visible"><path d={poleStar(20)} className="fill-fg" /><circle r={6.5} className="fill-fg" /></svg>
      </div>
    </>
  );
}

/** A small still star that marks something real, such as a fund. */
export function SmallStar({ x, y, size = 9 }: XY & { size?: number }) {
  return (
    <>
      <span aria-hidden="true" className="sky-glow absolute text-fg" style={{ width: size * 4, height: size * 4, left: x - size * 2, top: y - size * 2 }} />
      <span aria-hidden="true" className="sky-star pointer-events-none absolute text-fg" style={{ width: size, height: size, left: x - size / 2, top: y - size / 2 }} />
    </>
  );
}

/** Faint stars behind a picture, for use inside an svg. `hide` keeps them off words and out of filled parts. */
export function Dust({ width, height, hide }: { width: number; height: number; hide?: (at: XY) => boolean }) {
  return [0, 1, 2].map((size) => (
    <path key={size} fill="none" strokeLinecap="round" className="stroke-fg" strokeWidth={[1.3, 1.7, 2.3][size]} strokeOpacity={[0.35, 0.5, 0.7][size]}
          d={DUST.flatMap((d) => {
            const at = { x: d.x * width, y: d.y * height };
            return d.size === size && !hide?.(at) ? [`M${at.x.toFixed(1)} ${at.y.toFixed(1)}h.01`] : [];
          }).join('')} />
  ));
}

/** A slider with a round white handle and no track of its own. Draw the track yourself, or pass `track`. */
export function Slider({ track, className, ref, ...rest }: Omit<ComponentProps<'input'>, 'type'> & { track?: boolean; ref?: Ref<HTMLInputElement> }) {
  return (
    <input {...rest} ref={ref} type="range"
           className={clsx('block h-11 cursor-pointer appearance-none bg-transparent outline-none',
             '[&:focus-visible::-webkit-slider-thumb]:[outline-offset:3px] [&:focus-visible::-webkit-slider-thumb]:[outline:2px_solid_white] [&:focus-visible::-moz-range-thumb]:[outline-offset:3px] [&:focus-visible::-moz-range-thumb]:[outline:2px_solid_white]',
             '[&::-webkit-slider-runnable-track]:h-0.5 [&::-moz-range-track]:h-0.5',
             track ? '[&::-webkit-slider-runnable-track]:bg-white/30 [&::-moz-range-track]:bg-white/30' : '[&::-webkit-slider-runnable-track]:bg-transparent [&::-moz-range-track]:bg-transparent',
             '[&::-webkit-slider-thumb]:-mt-[10px] [&::-webkit-slider-thumb]:h-[22px] [&::-webkit-slider-thumb]:w-[22px] [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-fg',
             '[&::-moz-range-thumb]:h-[22px] [&::-moz-range-thumb]:w-[22px] [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-fg', className)} />
  );
}

/** When a press takes its own button away, the keyboard moves on to the button with this ref. `turn` is anything that changes with each press. */
export function useNextButton(turn: string | number) {
  const button = useRef<HTMLButtonElement>(null);
  const was = useRef(turn);
  useEffect(() => {
    if (was.current === turn) return;
    was.current = turn;
    button.current?.focus({ preventScroll: true });
  }, [turn]);
  return button;
}

/** The big line over a picture, and the one under it. Screen readers hear both when they change. */
export function BigWords({ small, big, rest }: { small: boolean; big: ReactNode; rest: ReactNode }) {
  return (
    <div aria-live="polite" className="pointer-events-none absolute left-0 top-0">
      <p className={clsx('tabular font-light', small ? 'text-h2 tracking-[-0.02em]' : 'text-figure')}>{big}</p>
      <p className={clsx('tabular font-light text-fg-2', small ? 'text-balance text-body' : 'text-h4')}>{rest}</p>
    </div>
  );
}

/** A slider with its name on the left and what it's set to on the right. */
export function Dial({ id, label, says, className, ...slider }: { id: string; label: ReactNode; says: ReactNode } & ComponentProps<typeof Slider>) {
  return (
    <div className={className}>
      <p className="flex flex-wrap justify-between gap-x-4 text-body-sm"><label htmlFor={id} className="text-fg-2">{label}</label><span className="tabular">{says}</span></p>
      <Slider id={id} track {...slider} className="w-full" />
    </div>
  );
}

/** The glass card under the main picture: words and a result on the left, a drawing on the right. */
export function LabPanel({ title, intro, result, detail, children, label }: {
  title: string; intro: ReactNode;
  /** The big line, and the sentence under it. Screen readers hear both when they change. */
  result: ReactNode; detail: ReactNode;
  children: ReactNode; label?: string;
}) {
  return (
    <section aria-label={label ?? title} className="glass grid gap-x-10 gap-y-6 rounded-2xl p-5 md:p-7 lg:grid-cols-[17.5rem_minmax(0,1fr)]">
      <div className="flex flex-col">
        <h2 className="text-h3 font-normal tracking-[-0.02em]">{title}</h2>
        <p className="mt-2 text-body-sm text-fg-2">{intro}</p>
        <div aria-live="polite" data-testid="panel-words" className="mt-6 lg:mt-auto">
          <p className="tabular text-h2 font-light tracking-[-0.02em]">{result}</p>
          <p className="mt-2 text-body-sm text-fg-2">{detail}</p>
        </div>
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

/** Three notes under the game: what you saw, why it happens, and what really happened. */
export function Notes({ children }: { children: ReactNode }) {
  return <section aria-label="What it means" className="grid gap-x-10 gap-y-8 md:grid-cols-[17.5rem_minmax(0,1fr)] xl:grid-cols-[17.5rem_minmax(0,17rem)_minmax(0,1fr)]">{children}</section>;
}

export function Note({ title, children, className, style }: { title: string; children: ReactNode; className?: string; style?: CSSProperties }) {
  return (
    <div className={className} style={style}>
      <h2 className="mb-3 text-body font-medium tracking-[-0.01em]">{title}</h2>
      <div className="text-body-sm text-fg-2">{children}</div>
    </div>
  );
}

/** The sum of the lesson, in large type. */
export const BigSum = ({ children }: { children: ReactNode }) => <p className="tabular mb-3 text-h2 font-light tracking-[-0.02em] text-fg">{children}</p>;

/** Where the real numbers come from. */
export const Sources = ({ children }: { children: ReactNode }) => <p className="mt-4 text-caption text-fg-3">{children}</p>;
