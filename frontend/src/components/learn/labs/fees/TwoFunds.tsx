'use client';

import { useRef, useState } from 'react';
import { tenth } from '@/lib/learn/draw';
import { PUT_IN, specks, twoFunds } from '@/lib/learn/fees';
import { LabPanel, Slider, SmallStar, useWidth } from '../../parts';
import { Specks } from './Specks';

const TALL = 212;
const MID = 102; // where both funds start
const LEFT = 44;
const y = (dollars: number) => tenth(MID - (dollars - PUT_IN) * 2.45);

/** Two funds that cancel out before fees. The dust is what each one takes. */
export function TwoFunds() {
  const box = useRef<HTMLDivElement>(null);
  const [each, setEach] = useState(20);
  const width = useWidth(box, 734);
  const small = width < 480;
  const right = width - (small ? 140 : 240);
  const t = twoFunds(each);
  const funds = [{ ...t.winner, before: y(PUT_IN + each), after: y(t.up) }, { ...t.loser, before: y(PUT_IN - each), after: y(t.down) }];
  const dust = specks(right, TALL, (px, py) => px > LEFT && funds.some((f) => {
    const along = (px - LEFT) / (right - LEFT);
    return py > MID + (f.before - MID) * along + 1 && py < MID + (f.after - MID) * along - 1;
  }));
  // Each fund's words stay on their own side of the line you started from.
  const tall = small ? 84 : 52;
  const tops = [Math.min(MID - 8 - tall, Math.max(0, funds[0].before - 10)), Math.max(MID + 8, Math.min(TALL - tall, funds[1].after - 10))];
  // Always two lines on a phone. A short amount would fit on one, and the slider would jump under your finger.
  const result = <span className="block max-w-[17rem] sm:max-w-none">{t.result}</span>;

  return (
    <LabPanel title="Now own two funds"
              intro="You put $100 in each of two made-up funds that charge 2 and 20. What one gains in a year, the other loses."
              result={result} detail={t.detail}>
      <div ref={box} className="relative" style={{ height: TALL }}>
        <svg width={width} height={TALL} aria-hidden="true" className="absolute inset-0 overflow-visible">
          <text x={LEFT - 14} y={MID + 4} textAnchor="end" className="tabular fill-fg-3 text-caption">$100</text>
          {funds.map((f, i) => (
            <g key={i}>
              <path d={`M${LEFT} ${MID}L${right} ${f.after}V${MID}Z`} className="fill-white/[0.05]" />
              <path d={`M${LEFT} ${MID}L${right} ${f.before}`} strokeWidth={1.25} className="stroke-white/60" />
              <path d={`M${LEFT} ${MID}L${right} ${f.after}`} strokeWidth={2.25} className="stroke-fg" />
              <path d={`M${right} ${f.before}V${f.after}`} strokeWidth={1.5} className="stroke-white/90" />
            </g>
          ))}
          <Specks paths={dust} />
          <path d={`M${LEFT} ${MID}H${right}`} className="stroke-white/40" />
        </svg>
        <SmallStar x={LEFT} y={MID} />
        {funds.map((f, i) => (
          <div key={i}>
            <SmallStar x={right} y={f.after} />
            <div className="tabular absolute text-balance text-caption text-fg-2" style={{ left: right + 18, right: 0, top: tops[i] }}>
              <p className="text-body-sm font-medium text-fg">{f.title}</p>
              <p>{f.takes}</p>
              <p className="text-fg-3">{f.why}</p>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-x-5 text-body-sm sm:mt-2">
        <label htmlFor="fees-each" className="text-fg-2">How far each fund moves</label>
        <Slider id="fees-each" track min={0} max={40} value={each} aria-valuetext={`${each}%. ${t.result}.`} onChange={(e) => setEach(Number(e.target.value))} className="order-last w-full sm:order-none sm:w-auto sm:flex-1" />
        <span className="tabular ml-auto w-9 text-right sm:ml-0">{each}%</span>
      </div>
    </LabPanel>
  );
}
