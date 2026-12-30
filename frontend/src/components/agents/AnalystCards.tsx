'use client';

import clsx from 'clsx';
import type { AnalystEvent } from '../../types/agents';
import { Panel } from '@/components/PageHeader';
import { Skeleton } from '@/components/ui/States';
import { formatNumber, formatShare, formatSigned } from '../../lib/format';
import { ANALYST_ORDER, scoreColor } from './deskFormat';
import { MicroLabel, ScoreBar, SeatError, SeatNote } from './DeskAtoms';

const REMITS: Record<string, string> = {
  fundamentals: 'Statements and valuation',
  technical: 'Price trend, levels and factors',
  news: 'Headlines and their outlets',
  sentiment: 'Volume, volatility and headline tone',
};

/** Same names the backend files under, so a card doesn't change title when it lands. */
const NAMES: Record<string, string> = {
  fundamentals: 'Fundamentals Analyst',
  technical: 'Technical Analyst',
  news: 'News Analyst',
  sentiment: 'Sentiment & Flow Analyst',
};

/** A seat still reading, drawn in the shape of the card it will become. */
function PendingCard({ role }: { role: string }) {
  return (
    <div role="status" aria-label={`${NAMES[role]} is reading`} className="flex flex-col rounded-xl well p-4">
      <p className="text-body-sm font-medium text-fg-2">{NAMES[role]}</p>
      <MicroLabel className="mt-0.5">{REMITS[role]}</MicroLabel>
      <Skeleton className="mt-3.5 h-1.5 w-full" />
      <div className="mt-4 flex flex-col gap-2">
        <Skeleton className="w-full" />
        <Skeleton className="w-5/6" />
        <Skeleton className="w-2/3" />
      </div>
    </div>
  );
}

function AnalystCard({ card }: { card: AnalystEvent }) {
  const color = scoreColor(card.score);
  return (
    <div className="flex flex-col rounded-xl well p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-body-sm font-medium text-fg">{card.label}</p>
          <MicroLabel className="mt-0.5">{REMITS[card.role]}</MicroLabel>
        </div>
        {/* The API fills a failed card with zeros, which would read as a score. */}
        {!card.error && (
          <span className="shrink-0 text-body font-medium tabular" style={{ color }}>
            {formatSigned(card.score)}
          </span>
        )}
      </div>

      {!card.error && (
        <div className="mt-2.5">
          <ScoreBar score={card.score} />
          <div className="mt-1 flex justify-between text-caption text-fg-3">
            <span>Weaker</span>
            <span className="tabular">Confidence {formatShare(card.confidence * 100, 0)}</span>
            <span>Stronger</span>
          </div>
        </div>
      )}

      {card.error ? (
        <div className="mt-3">
          <SeatError message={card.error} />
        </div>
      ) : (
        <>
          {card.report && (
            <p className="mt-3 text-body-sm text-fg-2">{card.report}</p>
          )}
          {card.key_points.length > 0 && (
            <ul className="mt-3 space-y-1.5">
              {card.key_points.map((point, i) => (
                <li key={i} className="flex gap-2 text-body-sm text-fg-2">
                  <span className="mt-2 h-1 w-1 shrink-0 rounded-full" style={{ background: color }} />
                  {point}
                </li>
              ))}
            </ul>
          )}
          {card.flags.length > 0 && (
            <div className="mt-3 border-t border-line pt-2">
              <MicroLabel>What would change this reading</MicroLabel>
              <ul className="mt-1 space-y-1">
                {card.flags.map((flag, i) => (
                  <li key={i} className="text-body-sm text-fg-2">{flag}</li>
                ))}
              </ul>
            </div>
          )}
          <SeatNote note={card.note} />
        </>
      )}
    </div>
  );
}

/**
 * The four specialist report cards. Each analyst sees only its own slice of the
 * data, so a disagreement between cards is real signal rather than noise — the
 * debate downstream is built on exactly that spread.
 */
export default function AnalystCards({
  cards, pending,
}: { cards: AnalystEvent[]; pending: boolean }) {
  if (cards.length === 0 && !pending) return null;

  const ordered = [...cards].sort(
    (a, b) => ANALYST_ORDER.indexOf(a.role) - ANALYST_ORDER.indexOf(b.role),
  );
  const filed = ordered.filter((c) => !c.error);
  const spread = filed.length > 1
    ? Math.max(...filed.map((c) => c.score)) - Math.min(...filed.map((c) => c.score))
    : null;

  return (
    <Panel title="Analyst team" level={2} id="desk-analysts-h">
      <p className="mb-4 text-body-sm text-fg-2">
        Four analysts each read one part of the data.
        {spread !== null && (
          <>
            {' '}Their scores are{' '}
            <span className={clsx('tabular', spread > 0.8 ? 'text-warn' : 'text-fg')}>{formatNumber(spread, 2)}</span>
            {spread > 0.8 ? ' apart, so they disagree.' : ' apart, so they broadly agree.'}
          </>
        )}
      </p>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
        {ordered.map((card) => <AnalystCard key={card.role} card={card} />)}
        {pending && ANALYST_ORDER.filter((r) => !cards.some((c) => c.role === r)).map((role) => (
          <PendingCard key={role} role={role} />
        ))}
      </div>
    </Panel>
  );
}
