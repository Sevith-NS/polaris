"use client";
import { Panel } from '@/components/PageHeader';
import { Spinner } from '@/components/ui/Spinner';
import { ErrorState, StaleNote } from '@/components/ui/States';
import clsx from 'clsx';
import { useApi } from '../../lib/useApi';
import type { DeepAnalysis, Failed } from '../../types/intel';
import FundamentalsPanel from './FundamentalsPanel';
import { AiDeepDive } from './AiDeepDive';
import { fmtPrice, phaseColor, PHASE_WORDS } from './format';
import { formatShare, formatSigned, toNumber, UNAVAILABLE } from '../../lib/format';

function PillarBar({ label, value }: { label: string; value: number | null }) {
  if (value === null) {
    return (
      <div className="flex items-center gap-2 py-0.5">
        <span className="w-24 shrink-0 text-caption capitalize text-fg-3">{label.replace('_', ' ')}</span>
        <span className="flex-1 text-caption text-fg-3">{UNAVAILABLE}</span>
      </div>
    );
  }
  // value in [-1, 1], center-anchored like the quant factor bars
  const pct = Math.min(Math.abs(value), 1) * 50;
  return (
    <div className="flex items-center gap-2 py-0.5">
      <span className="w-24 shrink-0 text-caption capitalize text-fg-3">{label.replace('_', ' ')}</span>
      <div className="relative h-1.5 flex-1 bg-white/[0.06]">
        <div className="absolute left-1/2 top-0 h-full w-px bg-line-strong" />
        <div
          className={clsx('absolute top-0 h-full', value >= 0 ? 'bg-up' : 'bg-down')}
          style={value >= 0 ? { left: '50%', width: `${pct}%` } : { right: '50%', width: `${pct}%` }}
        />
      </div>
      <span className={clsx('w-10 text-right text-caption tabular', value >= 0 ? 'text-up' : 'text-down')}>
        {formatSigned(value)}
      </span>
    </div>
  );
}

const PILLAR_NOTES: Record<string, string> = {
  fundamentals: 'The health score below',
  valuation: 'The price for each unit of profit, against its own average',
  technicals: 'The price trend',
  quant: 'A mix of price and volume signals',
  news: 'The tone of recent headlines',
};

/** What the volume check found, in words (deep_analysis.py sends the short ones). */
const VOLUME_WORDS: Record<string, string> = { confirming: 'Moving with the price', diverging: 'Moving against the price' };

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-caption text-fg-3">{label}</dt>
      <dd className="text-body-sm font-medium tabular text-fg">{children}</dd>
    </div>
  );
}

/** Five readings side by side, and where the price stands. */
export function ReadingsPanel({ data, currency }: { data: DeepAnalysis; currency: string | null }) {
  const pillars = Object.entries(data.readings.pillars);
  const tech = 'error' in data.technical ? null : data.technical;
  const pos = toNumber(tech?.pos_52w); // null * 100 would be a made-up 0%

  return (
    <Panel
      title="Readings"
      aside={tech && (
        <>Price trend <span className="font-medium" style={{ color: phaseColor(tech.phase) }}>{PHASE_WORDS[tech.phase] || tech.phase}</span></>
      )}
    >
      <p className="mb-4 max-w-prose text-body-sm text-fg-2">
        Each reading runs from −1, weak on that measure, to +1, strong. They stay side by side and are never
        blended into one call, so you weigh them.
      </p>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.2fr_1fr]">
        <div>
          {pillars.map(([k, v]) => (
            <PillarBar key={k} label={k} value={v} />
          ))}
        </div>
        <dl className="text-caption text-fg-3">
          {pillars.map(([k]) => (
            <div key={k} className="flex gap-2 py-0.5">
              <dt className="w-24 shrink-0 capitalize text-fg-2">{k}</dt>
              <dd>{PILLAR_NOTES[k] ?? k}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="mt-4 border-t border-line pt-4">
        {tech ? (
          <>
            <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <Fact label="Support">{fmtPrice(tech.support?.near, currency)}</Fact>
              <Fact label="Resistance">{fmtPrice(tech.resistance?.near, currency)}</Fact>
              <Fact label="Volume">{VOLUME_WORDS[tech.volume_read] ?? tech.volume_read ?? UNAVAILABLE}</Fact>
              <Fact label="52-week range">{pos === null ? UNAVAILABLE : `${formatShare(pos * 100, 0)} of the way up`}</Fact>
            </dl>
            <p className="mt-3 max-w-prose text-caption text-fg-2">{tech.phase_note} {tech.volume_note}</p>
          </>
        ) : (
          <p className="text-body-sm text-fg-2">{(data.technical as Failed).error}</p>
        )}
      </div>
    </Panel>
  );
}

/** Loading and loaded share it, so the first card stays where the loading one was. */
const stack = 'flex flex-col gap-5';

/**
 * The deep dive: five readings side by side (no blended call, no conviction,
 * no "buy below" price), technical phase, the fundamentals X-ray, and an AI
 * write-up (AiDeepDive) that explains the data without recommending anything.
 */
export default function DeepAnalysisSection({ symbol, currency }: { symbol: string; currency: string | null }) {
  const analysis = useApi<DeepAnalysis>(`/api/deep-analysis?symbol=${encodeURIComponent(symbol)}`);
  const { data, error, loading, reload } = analysis;

  if (loading && !data) {
    return (
      <div className={stack}>
        <div role="status" className="glass rounded-2xl flex items-center gap-3 p-5 md:p-6">
          <Spinner size={22} className="shrink-0 text-fg-2" />
          <p className="text-body-sm text-fg-2">
            Running deep analysis for {symbol}. Reading statements, valuation history, phase and news…
          </p>
        </div>
      </div>
    );
  }
  // A 429 or 5xx must not silently unmount the section: say why it's missing.
  if (error && !data) return <ErrorState error={error} title="Couldn't load the fundamentals" onRetry={reload} />;
  // Only vanish when there is genuinely nothing to show and nothing to explain.
  if (!data) return null;

  return (
    <div className={stack}>
      <h2 className="sr-only">Fundamentals</h2>
      <StaleNote state={analysis} />
      <ReadingsPanel data={data} currency={currency} />

      {/* ---- Fundamentals X-ray ---- */}
      <FundamentalsPanel data={data.fundamentals} currency={currency} />

      <AiDeepDive symbol={symbol} data={data} />
    </div>
  );
}
