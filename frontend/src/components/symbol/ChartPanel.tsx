'use client';

import clsx from 'clsx';
import { useMemo, useState } from 'react';
import Chart from '@/components/Chart';
import { AlertSheet } from '@/components/alerts/AlertSheet';
import { NavAlerts } from '@/components/ui/icons';
import { Segmented } from '@/components/ui/Segmented';
import { ErrorState, LoadingBlock, StaleNote } from '@/components/ui/States';
import { useToast } from '@/components/ui/Toast';
import { draggedLevel, movedMessage } from '@/lib/alertDrag';
import { describeAlert } from '@/lib/alerts';
import { apiPatch, errorMessage } from '@/lib/api';
import { readStorage, useBrowserValue, useMediaQuery, writeStorage } from '@/lib/browser';
import { chartSummary } from '@/lib/chartSummary';
import { zoneNote } from '@/lib/chartTime';
import { useAlerts } from '@/lib/useAlerts';
import { optimistic, useApi } from '@/lib/useApi';
import type { Alert, AlertKind, Quote } from '@/types/api';
import type { QuantLevels } from '@/types/quant';

/** Each range loads extra history so long overlays (EMA 200) are warmed up at the left edge. */
const TIMEFRAMES = [
  { id: '5m', label: '5m', range: '1mo', visibleBars: 375 },
  { id: '15m', label: '15m', range: '1mo', visibleBars: 250 },
  { id: '60m', label: '1h', range: '2y', visibleBars: 500 },
  { id: '1d', label: '1D', range: '5y', visibleBars: 252 },
  { id: '1wk', label: '1W', range: 'max', visibleBars: 260 },
] as const;
type TfId = (typeof TIMEFRAMES)[number]['id'];

type Bar = { time: string | number; open: number; high: number; low: number; close: number };
type ChartResponse = { quotes: (Bar & { volume: number })[]; range_clamped: boolean; range: string; requested_range: string; interval: string; exchange_timezone: string | null };

const PLAN_KEY = 'flint.chart.plan-lines.v1';

export function ChartPanel({ symbol, currency, levels }: { symbol: string; currency: string | null; levels?: QuantLevels }) {
  const toast = useToast();
  const [tf, setTf] = useState<TfId>('1d');
  // On a phone, tall enough for the drawing rail's eight 44px buttons.
  const height = useMediaQuery('(max-width: 767px)') ? 368 : 480;
  const storedPlan = useBrowserValue(() => readStorage(PLAN_KEY) !== 'off', true);
  const [planOverride, setPlanOverride] = useState<boolean | null>(null);
  const showPlan = planOverride ?? storedPlan;
  const frame = TIMEFRAMES.find((t) => t.id === tf)!;
  const chart = useApi<ChartResponse>(
    `/api/chart?symbol=${encodeURIComponent(symbol)}&interval=${frame.id}&range=${frame.range}`,
  );
  const { data, error, loading, reload } = chart;
  const alerts = useAlerts();
  const quote = useApi<Quote>(`/api/quote?symbol=${encodeURIComponent(symbol)}`, { freshMs: 30_000 }); // the page keeps it fresh
  const [sheet, setSheet] = useState<{ open: boolean; kind?: AlertKind; threshold?: string }>({ open: false });

  const togglePlan = () => {
    const next = !showPlan;
    writeStorage(PLAN_KEY, next ? 'on' : 'off');
    setPlanOverride(next);
  };

  const bars = useMemo(() => {
    const key = (t: string | number) => (typeof t === 'number' ? t : new Date(t).getTime() / 1000);
    const sorted = (data?.quotes ?? [])
      .filter((q) => q.open != null && q.close != null && q.time != null)
      .map(({ time, open, high, low, close }) => ({ time, open, high, low, close }))
      .sort((a, b) => key(a.time) - key(b.time));
    return sorted.filter((b, i) => i === 0 || b.time !== sorted[i - 1].time);
  }, [data]);
  const lastClose = bars.at(-1)?.close;
  const timeZone = data?.exchange_timezone ?? null;
  const intraday = typeof bars[0]?.time === 'number';
  const chartBars = bars as Parameters<typeof Chart>[0]['data'];

  // From a chart price: above the last close means "rises to", below means "falls to".
  const addAlert = (price?: number) => setSheet({
    open: true,
    threshold: price === undefined ? undefined : String(price),
    kind: price !== undefined && lastClose !== undefined && price < lastClose ? 'price_below' : 'price_above',
  });

  /** Save a new level. It shows at once, and a failure puts the line back and says why. */
  const moveAlert = async (a: Alert, threshold: string, canUndo: boolean) => {
    try {
      await optimistic<{ alerts: Alert[] }>('/api/alerts',
        (d) => ({ ...d, alerts: d.alerts.map((x) => (x.id === a.id ? { ...x, threshold } : x)) }),
        () => apiPatch(`/api/alerts/${a.id}`, { threshold }));
      toast.show({
        message: movedMessage(a, threshold, currency),
        action: canUndo ? { label: 'Undo', onClick: () => void moveAlert(a, a.threshold, false) } : undefined,
      });
    } catch (err) {
      toast.show({ message: errorMessage(err), tone: 'error' });
    }
  };

  // Alerts are checked against the quote, so that is the price a line stops at.
  const latest = quote.data?.regularMarketPrice || lastClose;
  const alertOf = (id: string) => alerts.data?.alerts.find((a) => a.id === id);
  const levelOf = (id: string, price: number) => {
    const a = alertOf(id);
    return a && a.kind !== 'move_pct' && latest !== undefined ? draggedLevel(price, a.kind, latest) : null;
  };
  const lineDrag = latest === undefined ? undefined : {
    level: levelOf,
    onDrop: (id: string, level: string) => {
      const a = alertOf(id);
      const now = levelOf(id, Number(level)); // the price may have moved since the last pull
      if (a && now !== null) void moveAlert(a, now, true);
    },
  };

  const priceLines = useMemo(() => {
    const plan = showPlan && levels ? ([
      { price: levels.entry, color: '--fg', lineStyle: 0, lineWidth: 2, title: 'Entry' },
      { price: levels.stop_loss, color: '--red', lineStyle: 3, lineWidth: 2, title: 'Stop' },
      { price: levels.target_1, color: '--green', lineStyle: 3, lineWidth: 1, title: 'T1' },
      { price: levels.target_2, color: '--green', lineStyle: 3, lineWidth: 2, title: 'T2' },
    ] as const).filter((l) => l.price != null) : [];
    // Live price alerts on this symbol, dashed, so the chart shows what is waiting to fire. The id makes them draggable.
    const waiting = (alerts.data?.alerts ?? [])
      .filter((a) => a.status === 'active' && a.kind !== 'move_pct' && a.symbol.toUpperCase() === symbol.toUpperCase())
      .map((a) => ({ id: a.id, price: Number(a.threshold), color: '--fg-2', lineStyle: 2, lineWidth: 1, title: 'Alert' } as const));
    const lines = [...plan, ...waiting].map((l) => ({ ...l, axisLabelVisible: true, axisLabelTextColor: '--ink-0' }));
    return lines.length ? lines : undefined;
  }, [levels, showPlan, alerts.data, symbol]);

  return (
    <section aria-label="Price chart" className="glass flex flex-col gap-3 rounded-2xl p-4 md:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented label="Timeframe" value={tf} onChange={setTf} options={[...TIMEFRAMES]} />
        <div className="flex items-center gap-1">
          {/* Keeps its place until the plan is here, so the row never wraps and pushes the chart down. */}
          <button type="button" aria-pressed={showPlan} onClick={togglePlan}
                  className={clsx('min-h-11 px-2 text-table text-fg-2 underline-offset-4 hover:text-fg hover:underline lg:min-h-9', !levels && 'invisible')}>
            {showPlan ? 'Hide plan lines' : 'Show plan lines'}
          </button>
          <button type="button" onClick={() => addAlert()}
                  className="flex min-h-11 items-center gap-1.5 px-2 text-table text-fg-2 hover:text-fg lg:min-h-9">
            <NavAlerts size={16} aria-hidden="true" /> Add alert
          </button>
        </div>
      </div>
      {data?.range_clamped && (
        <p className="text-caption text-fg-3">
          {data.interval} history is limited to {data.range} by the data provider (you asked for {data.requested_range}).
        </p>
      )}
      {/* Grows with the card: on lg the grid row is as tall as the plan column beside it. */}
      <div className="flex flex-1 flex-col" style={{ minHeight: height }}>
        {loading && !bars.length ? <LoadingBlock label="Loading the chart" className="flex-1" />
          : error && !bars.length ? <ErrorState error={error} title="Couldn't load the chart" onRetry={reload} />
          : bars.length ? (
            <Chart data={chartBars} visibleBars={frame.visibleBars} height={height} fill symbol={symbol} timeZone={timeZone}
                   summary={chartSummary(symbol, chartBars.slice(-frame.visibleBars), timeZone)}
                   colors={{ priceLines }} onAddAlert={addAlert} lineDrag={lineDrag} />
          ) : <p className="py-12 text-center text-body-sm text-fg-2">No price history for this timeframe.</p>}
      </div>
      <StaleNote state={chart} />
      {intraday && <p className="text-caption text-fg-3">{zoneNote(timeZone)}</p>}
      <p className="hidden text-caption text-fg-3 lg:block">
        Right-click the chart to set an alert at that price. Lines marked Alert are your alerts.
        <span className="hidden [@media(any-hover:hover)_and_(any-pointer:fine)]:inline"> Drag an alert line to move it.</span>
      </p>
      <AlertSheet open={sheet.open} initialSymbol={symbol} initialKind={sheet.kind} initialThreshold={sheet.threshold}
                  onClose={() => setSheet((s) => ({ ...s, open: false }))}
                  onSaved={(saved) => { alerts.reload(); toast.show({ message: `Alert set. ${describeAlert(saved, currency)}.` }); }} />
    </section>
  );
}
