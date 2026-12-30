'use client';

import { useEffect, useRef } from 'react';
import { ColorType, LineSeries, LineStyle, createChart, type Time } from 'lightweight-charts';
import { cssVar, withAlpha } from '@/lib/theme';

type Point = { date: string; index: number };

const toLine = (points: Point[]) => points.map((p) => ({ time: p.date as Time, value: p.index }));

/**
 * Growth of 100 for a paper portfolio, in paper blue, against its benchmark,
 * on one axis.
 */
export function PerformanceChart({ portfolio, benchmark, height }: {
  portfolio: Point[]; benchmark?: Point[]; height: number;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!ref.current) return;
    const grid = withAlpha(cssVar('--fg'), 0.04), edge = withAlpha(cssVar('--fg'), 0.1);
    const chart = createChart(ref.current, {
      layout: { background: { type: ColorType.Solid, color: 'transparent' }, textColor: cssVar('--fg-2') },
      autoSize: true,
      height,
      grid: { vertLines: { color: grid }, horzLines: { color: grid } },
      timeScale: { borderColor: edge },
      rightPriceScale: { borderColor: edge, entireTextOnly: true },
      crosshair: { mode: 1 },
    });
    if (benchmark?.length) {
      chart.addSeries(LineSeries, {
        color: cssVar('--fg-3'), lineWidth: 1, lineStyle: LineStyle.Dashed, priceLineVisible: false, lastValueVisible: true,
      }).setData(toLine(benchmark));
    }
    chart.addSeries(LineSeries, {
      color: cssVar('--paper'), lineWidth: 2, priceLineVisible: false,
    }).setData(toLine(portfolio));
    chart.timeScale().fitContent();
    return () => chart.remove();
  }, [portfolio, benchmark, height]);

  return <div ref={ref} style={{ height }} className="w-full" role="figure" aria-label="Growth of 100 over time" />;
}
