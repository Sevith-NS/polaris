import { useId } from 'react';

/** The horizon from end to end. It's highest in the middle, like the edge of the earth, and its ends are `bend` lower. */
export type Arc = { from: number; to: number; y: number; bend: number };
/** How high the horizon runs at one place. */
export const horizonAt = (x: number, { from, to, y, bend }: Arc) => y + bend * (1 - (2 * (x - from)) / (to - from)) ** 2;

type Stop = [offset: number, opacity: number];
const ACROSS: Stop[] = [[0, 0], [0.12, 0.5], [0.5, 0.95], [0.88, 0.5], [1, 0]];
const UPWARD: Stop[] = [[0, 0.2], [0.08, 0.13], [0.3, 0.055], [0.62, 0.016], [1, 0]];
const SIDES: Stop[] = [[0, 0], [0.25, 0.7], [0.5, 1], [0.75, 0.7], [1, 0]];
const stops = (list: Stop[]) => list.map(([offset, opacity]) => <stop key={offset} offset={offset} stopColor="currentColor" stopOpacity={opacity} />);

/** The line where every star started the day, and the light that hangs just above it at night. */
export function Horizon({ arc, light = 240 }: { arc: Arc; light?: number }) {
  const id = useId();
  const { from, to, y, bend } = arc;
  const line = `M${from} ${y + bend}Q${(from + to) / 2} ${y - bend} ${to} ${y + bend}`;
  const area = { x: from, y: y - light, width: to - from, height: light + bend };
  return (
    <g className="text-fg">
      <defs>
        <linearGradient id={`${id}line`} gradientUnits="userSpaceOnUse" x1={from} x2={to}>{stops(ACROSS)}</linearGradient>
        <linearGradient id={`${id}light`} gradientUnits="userSpaceOnUse" x1={0} x2={0} y1={y} y2={y - light}>{stops(UPWARD)}</linearGradient>
        <linearGradient id={`${id}sides`} gradientUnits="userSpaceOnUse" x1={from} x2={to}>{stops(SIDES)}</linearGradient>
        <mask id={`${id}mask`} maskUnits="userSpaceOnUse" {...area}><rect {...area} fill={`url(#${id}sides)`} /></mask>
      </defs>
      <path d={`${line}V${y - light}H${from}Z`} fill={`url(#${id}light)`} mask={`url(#${id}mask)`} />
      <path d={line} fill="none" stroke={`url(#${id}line)`} strokeWidth={1.25} />
    </g>
  );
}
