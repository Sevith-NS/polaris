'use client';

import { Panel } from '@/components/PageHeader';
import { Sources } from '@/components/intel/Sources';
import { TrendingUp, TrendingDown } from '@/components/ui/icons';
import type { ContextEvent, SummaryEvent } from '../../types/agents';
import { missingData } from '../../lib/agentsDesk';
import { ACCENT } from './deskFormat';
import { MicroLabel, SeatError, SeatNote, TintPanel } from './DeskAtoms';
import { LoadingBlock } from '@/components/ui/States';

/** Where the summary will land while the chair is still writing it. */
export function SummaryPending() {
  return (
    <Panel title="Desk summary" level={2} id="desk-summary-h">
      <LoadingBlock lines={4} label="Writing the desk summary" />
    </Panel>
  );
}

/**
 * The desk's balanced write-up: what the data shows, the strongest evidence
 * each way, where the two cases disagree, what to watch, and how the plan's
 * levels were computed. No winner, no stance, no rating. Below it, the
 * headlines the AI read and the data it went without.
 */
export default function SummaryPanel({ summary, sources, engines }: {
  summary: SummaryEvent; sources?: ContextEvent['sources']; engines: ContextEvent['engines'];
}) {
  const missing = missingData(engines);
  return (
    <Panel title="Desk summary" level={2} id="desk-summary-h">
      <p className="mb-4 text-body-sm text-fg-2">A balanced view of both sides, with no rating.</p>
      {summary.error ? <SeatError message={summary.error} /> : (
        <div className="space-y-4">
          {summary.summary && <p className="text-body text-fg">{summary.summary}</p>}

          {(summary.going_well || summary.could_go_wrong) && (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {summary.going_well && (
                <TintPanel color={ACCENT.green}>
                  <MicroLabel className="mb-1 flex items-center gap-1.5"><TrendingUp size={12} /> Going well</MicroLabel>
                  <p className="text-body-sm text-fg-2">{summary.going_well}</p>
                </TintPanel>
              )}
              {summary.could_go_wrong && (
                <TintPanel color={ACCENT.red}>
                  <MicroLabel className="mb-1 flex items-center gap-1.5"><TrendingDown size={12} /> Could go wrong</MicroLabel>
                  <p className="text-body-sm text-fg-2">{summary.could_go_wrong}</p>
                </TintPanel>
              )}
            </div>
          )}

          {summary.disagreement && (
            <div>
              <MicroLabel className="mb-1">Where the cases disagree</MicroLabel>
              <p className="text-body-sm text-fg-2">{summary.disagreement}</p>
            </div>
          )}

          {summary.what_to_watch.length > 0 && (
            <div>
              <MicroLabel className="mb-1">What to watch</MicroLabel>
              <ul className="list-disc space-y-1 pl-5 text-body-sm text-fg-2">
                {summary.what_to_watch.map((w) => <li key={w}>{w}</li>)}
              </ul>
            </div>
          )}

          {summary.plan_explained && (
            <div className="rounded-xl well p-4">
              <MicroLabel className="mb-1">How the plan was computed</MicroLabel>
              <p className="text-body-sm text-fg-2">{summary.plan_explained}</p>
            </div>
          )}

          <SeatNote note={summary.note} />
          {sources && <Sources sources={sources} />}
          {missing && <p className="text-body-sm text-fg-2">{missing}</p>}
          <p className="border-t border-line pt-3 text-caption text-fg-3">
            The desk explains the data. It doesn&apos;t tell you what to do. Information only, not
            investment advice.
          </p>
        </div>
      )}
    </Panel>
  );
}
