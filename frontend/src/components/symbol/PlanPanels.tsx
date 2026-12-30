'use client';

import clsx from 'clsx';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/Button';
import { EmptyState, ErrorState, Skeleton, StaleNote } from '@/components/ui/States';
import { formatMoney, formatNumber, formatPct, formatShare, formatSigned } from '@/lib/format';
import type { AssetClass } from '@/lib/instrument';
import { riskWords, sizeWords, type SizeResult } from '@/lib/sizing';
import type { ApiState } from '@/lib/useApi';
import type { Quote } from '@/types/api';
import type { MlInsights, QuantSignals } from '@/types/quant';
import { rewardWords, stopWords, volumeWords } from './planWords';

export function KV({ label, children, hint, note }: {
  label: string; children: ReactNode; hint?: ReactNode; /** Small words too long to share the value's line. */ note?: ReactNode;
}) {
  return (
    <div className="flex min-h-10 items-baseline justify-between gap-4 border-b border-line py-2">
      <dt className="text-body-sm text-fg-2">{label}</dt>
      <dd className="text-right text-body-sm tabular">
        {children}
        {hint && <span className="ml-1.5 text-caption text-fg-3">{hint}</span>}
        {note && <span className="block text-caption text-fg-3">{note}</span>}
      </dd>
    </div>
  );
}

/** Overview column: the plan in one glance, sized to the user's own risk. */
export function PlanSummary({ quant, loading = false, currency, size, sizing = false, baseCurrency, riskPct, onTrade, canTrade, assetClass }: {
  quant: QuantSignals | undefined;
  /** Draws the same rows without their numbers, so the card keeps its height when they arrive. */
  loading?: boolean;
  currency: string | null;
  size: SizeResult | null;
  /** The account, the rate or the price is still on its way, so there is no size yet. */
  sizing?: boolean;
  baseCurrency: string | null;
  riskPct: number | null;
  onTrade: () => void;
  canTrade: boolean;
  assetClass: AssetClass;
}) {
  const l = quant?.levels;
  const short = l?.side === 'short';
  const sized = size !== null && size.quantity > 0;
  const wait = sizing && !size && !short ? <Skeleton className="w-24" /> : null;
  return (
    <section aria-labelledby="plan-h" aria-busy={loading} className="glass rounded-2xl p-5 md:p-6 flex flex-col gap-3">
      <div className="flex items-baseline justify-between">
        <h2 id="plan-h" className="flex items-center gap-3 text-micro uppercase text-fg"><span aria-hidden="true" className="ring-dot text-fg" />Trade plan</h2>
        <span className="text-caption text-fg-3">From daily prices</span>
      </div>
      {loading ? (
        <>
          <p role="status" className="sr-only">Loading the trade plan</p>
          <dl aria-hidden="true">
            {['Plan side', 'Entry', 'Stop', 'Target 1', 'Target 2', 'Size at the entry price', 'At risk if stopped'].map((label, i) => (
              <KV key={label} label={label} note={i > 0 && i < 6 ? <>&nbsp;</> : undefined}><Skeleton className="w-24" /></KV>
            ))}
          </dl>
        </>
      ) : !quant || !l ? (
        <EmptyState title="No plan for this symbol">
          There isn&apos;t enough clean price history to compute entry, stop and targets. Check the chart and try another timeframe or symbol.
        </EmptyState>
      ) : (
        <dl>
          <KV label="Plan side">{short ? 'Short, for a falling price' : 'Long, for a rising price'}</KV>
          <KV label="Entry" note={l.entry == null ? undefined : 'limit order'}>{formatMoney(l.entry, currency)}</KV>
          <KV label="Stop" note={stopWords(l, quant.indicators?.atr_14)}>{formatMoney(l.stop_loss, currency)}</KV>
          <KV label="Target 1" note={rewardWords(l.r_multiple_1)}>{formatMoney(l.target_1, currency)}</KV>
          <KV label="Target 2" note={rewardWords(l.r_multiple_2)}>{formatMoney(l.target_2, currency)}</KV>
          <KV label="Size at the entry price" note={sized && riskPct ? `${riskPct}% risk` : short ? 'no short selling on paper' : undefined}>
            {wait ?? sizeWords(size, assetClass)}
          </KV>
          <KV label="At risk if stopped">{wait ?? <span className={clsx(sized && 'text-down')}>{riskWords(size, baseCurrency)}</span>}</KV>
        </dl>
      )}
      {size?.cappedByCash && <p className="text-caption text-warn">Cash limits this size below your risk budget.</p>}
      <p className="text-caption text-fg-3">Levels computed from price history by a published formula. Not a recommendation. You decide whether to trade.</p>
      <Button variant="paper" onClick={onTrade} disabled={!canTrade}>Paper trade</Button>
    </section>
  );
}

export function KeyStats({ symbol, quote, currency }: {
  symbol: string;
  /** Undefined while it loads. */
  quote: Pick<Quote, 'fiftyTwoWeekHigh' | 'fiftyTwoWeekLow' | 'regularMarketVolume' | 'regularMarketTime' | 'previousClose'> | undefined;
  currency: string | null;
}) {
  const volume = quote && volumeWords(symbol, quote);
  const money = (value: number | null | undefined) => (quote ? formatMoney(value, currency) : <Skeleton className="w-24" />);
  return (
    <section aria-labelledby="stats-h" aria-busy={!quote} className="glass rounded-2xl p-5 md:p-6 flex flex-col gap-3">
      <h2 id="stats-h" className="flex items-center gap-3 text-micro uppercase text-fg"><span aria-hidden="true" className="ring-dot text-fg" />Key stats</h2>
      <dl>
        <KV label="Previous close">{money(quote?.previousClose)}</KV>
        <KV label="52-week high">{money(quote?.fiftyTwoWeekHigh)}</KV>
        <KV label="52-week low">{money(quote?.fiftyTwoWeekLow)}</KV>
        <KV label="Volume" note={volume?.session}>{volume ? volume.value : <Skeleton className="w-24" />}</KV>
      </dl>
    </section>
  );
}

function FactorBar({ label, value }: { label: string; value: number }) {
  const width = Math.min(Math.abs(value), 1) * 50;
  const up = value >= 0;
  return (
    <div className="grid grid-cols-[8rem_1fr_3.5rem] items-center gap-3 py-1.5">
      <span className="text-body-sm capitalize text-fg-2">{label.replace(/_/g, ' ')}</span>
      <span className="relative h-1.5 bg-white/[0.06]" aria-hidden="true">
        <span className="absolute inset-y-0 left-1/2 w-px bg-line-strong" />
        <span className={clsx('absolute inset-y-0', up ? 'left-1/2 bg-up' : 'right-1/2 bg-down')} style={{ width: `${width}%` }} />
      </span>
      <span className={clsx('text-right text-table tabular', up ? 'text-up' : 'text-down')}>
        {formatSigned(value)}
      </span>
    </div>
  );
}

/** Plan tab: how the plan was reached, every input visible. */
export function PlanDetail({ quant, ml, currency }: {
  quant: QuantSignals | undefined; ml: ApiState<MlInsights>; currency: string | null;
}) {
  if (!quant?.levels) {
    return <EmptyState title="No plan for this symbol">There isn&apos;t enough clean price history to compute a plan.</EmptyState>;
  }
  const l = quant.levels;
  const ind = quant.indicators;
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <section aria-labelledby="levels-h" className="glass rounded-2xl p-5 md:p-6 flex flex-col gap-3">
        <h2 id="levels-h" className="flex items-center gap-3 text-micro uppercase text-fg"><span aria-hidden="true" className="ring-dot text-fg" />Levels and odds</h2>
        <dl>
          <KV label="Entry (limit)" hint={l.fill_probability != null ? `${formatShare(l.fill_probability * 100, 0)} fill in 5 days` : undefined}>{formatMoney(l.entry, currency)}</KV>
          <KV label="Stop" hint={l.atr_stop_mult != null ? `${formatNumber(l.atr_stop_mult, 2)}× ATR or swing` : undefined}>{formatMoney(l.stop_loss, currency)}</KV>
          <KV label="Target 1" hint={l.win_probability != null ? `${formatShare(l.win_probability * 100, 0)} reach before stop` : undefined}>{formatMoney(l.target_1, currency)}</KV>
          <KV label="Target 2" hint={l.expectancy_r != null ? `expectancy ${formatSigned(l.expectancy_r)}R` : undefined}>{formatMoney(l.target_2, currency)}</KV>
          <KV label="Composite score">{formatSigned(quant.composite_score)}</KV>
        </dl>
      </section>

      {quant.factors && (
        <section aria-labelledby="factors-h" className="glass rounded-2xl p-5 md:p-6 flex flex-col gap-3">
          <h2 id="factors-h" className="flex items-center gap-3 text-micro uppercase text-fg"><span aria-hidden="true" className="ring-dot text-fg" />Factor readings</h2>
          <p className="text-caption text-fg-3">Each factor reads from {'−'}1 (weaker on that measure) to +1 (stronger). The levels are solved from their weighted sum, the composite score.</p>
          <div>{Object.entries(quant.factors).map(([k, v]) => <FactorBar key={k} label={k} value={v} />)}</div>
        </section>
      )}

      {ind && (
        <section aria-labelledby="tech-h" className="glass rounded-2xl p-5 md:p-6 flex flex-col gap-3">
          <h2 id="tech-h" className="flex items-center gap-3 text-micro uppercase text-fg"><span aria-hidden="true" className="ring-dot text-fg" />Technical readout</h2>
          <dl>
            <KV label="RSI (14)" hint={ind.rsi_14 >= 70 ? 'overbought' : ind.rsi_14 <= 30 ? 'oversold' : undefined}>{formatNumber(ind.rsi_14, 1)}</KV>
            <KV label="Z-score (20 days)">{formatNumber(ind.zscore_20d, 2)}</KV>
            {ind.half_life_days ? <KV label="Mean-reversion half-life">{formatNumber(ind.half_life_days, 1)} days</KV> : null}
            <KV label="VWAP (20 days)" hint={formatPct(ind.vwap_deviation_pct)}>{formatMoney(ind.vwap_20d, currency)}</KV>
            <KV label="ATR (14)">{formatMoney(ind.atr_14, currency)}</KV>
            <KV label="Realised volatility" hint={`${ind.vol_regime_percentile}th percentile`}>{formatShare(ind.realized_vol_annual * 100)} a year</KV>
            <KV label="Bollinger %B">{formatNumber(ind.bollinger_pct_b, 2)}</KV>
          </dl>
        </section>
      )}

      {ml.error && !ml.data ? <ErrorState error={ml.error} title="Couldn't load the news sentiment" onRetry={ml.reload} /> : null}
      {ml.data && (
        <section aria-labelledby="ml-h" className="glass rounded-2xl p-5 md:p-6 flex flex-col gap-3">
          <h2 id="ml-h" className="flex items-center gap-3 text-micro uppercase text-fg"><span aria-hidden="true" className="ring-dot text-fg" />Sentiment</h2>
          <dl>
            <KV label="News sentiment">{ml.data.fear_greed_index === null ? 'Unavailable' : `${ml.data.fear_greed_index} of 100`}</KV>
          </dl>
          <StaleNote state={ml} />
        </section>
      )}
    </div>
  );
}
