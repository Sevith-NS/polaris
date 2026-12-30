'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Panel } from '@/components/PageHeader';
import { Button } from '@/components/ui/Button';
import { Play, Square, WifiOff } from '@/components/ui/icons';
import type {
  AnalystEvent, ContextEvent, DebateEvent, DeskEvent, DeskStage, RulesEvent, SummaryEvent,
} from '../../types/agents';
import { streamDesk } from '../../lib/agentsDesk';
import { errorMessage } from '../../lib/api';
import { usePortfolio } from '../../context/PortfolioContext';
import { formatDateTime, formatDuration, formatMoney, formatQuantity, formatSigned } from '../../lib/format';
import { deskPortfolio } from '../../lib/positions';
import AnalystCards from './AnalystCards';
import DebateTranscript from './DebateTranscript';
import SummaryPanel, { SummaryPending } from './SummaryPanel';
import RulesPanel from './RulesPanel';
import DeskNotes, { focusDeskNotes } from './DeskNotes';
import DeskProgress from './DeskProgress';

interface DeskState {
  context: ContextEvent | null;
  analysts: AnalystEvent[];
  debate: DebateEvent[];
  summary: SummaryEvent | null;
  rules: RulesEvent | null;
  stage: DeskStage | null;
  message: string;
  elapsedMs: number | null;
  /** Set when the run left Gemini mid-flight because its quota was exhausted. */
  failover: string | null;
  fallbackCalls: number;
  /** Epoch ms of the click and of each stage's first status event, for the progress clock. */
  startedAt: number | null;
  stageStarts: Partial<Record<DeskStage, number>>;
}

const EMPTY: DeskState = {
  context: null, analysts: [], debate: [], summary: null, rules: null,
  stage: null, message: '', elapsedMs: null, failover: null, fallbackCalls: 0,
  startedAt: null, stageStarts: {},
};

/**
 * The research desk: four analysts read a symbol separately, the case for
 * strength and the case for caution argue it out, a balanced summary explains
 * the data and how the plan was computed, and "Your rules" works out what your
 * own risk setting implies. Streamed turn by turn. It explains; it never tells
 * you what to do. See backend/agents_desk.py.
 */
export default function TradingDeskSection({ symbol }: { symbol: string }) {
  const [state, setState] = useState<DeskState>(EMPTY);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState('');
  const [notesKey, setNotesKey] = useState(0);
  const [showNotes, setShowNotes] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const { book } = usePortfolio();

  // A run is tied to the symbol it was opened on — switching tickers has to
  // clear it, or a later event would land in the wrong stock's transcript.
  const [runSymbol, setRunSymbol] = useState(symbol);
  if (runSymbol !== symbol) {
    setRunSymbol(symbol);
    setState(EMPTY);
    setError('');
    setRunning(false);
  }
  // ...and abort the old symbol's run (also on unmount).
  useEffect(() => () => { abortRef.current?.abort(); abortRef.current = null; }, [symbol]);

  const apply = useCallback((event: DeskEvent) => {
    const at = Date.now();
    setState((prev) => {
      switch (event.type) {
        case 'status':
          return {
            ...prev, stage: event.stage, message: event.message,
            stageStarts: prev.stageStarts[event.stage] ? prev.stageStarts : { ...prev.stageStarts, [event.stage]: at },
          };
        case 'context':
          return { ...prev, context: event };
        case 'analyst':
          return { ...prev, analysts: [...prev.analysts.filter((a) => a.role !== event.role), event] };
        case 'debate':
          return { ...prev, debate: [...prev.debate, event] };
        case 'summary':
          return { ...prev, summary: event };
        case 'rules':
          return { ...prev, rules: event };
        case 'notice':
          return { ...prev, failover: event.message };
        case 'done':
          return {
            ...prev,
            elapsedMs: event.elapsed_ms,
            message: '',
            fallbackCalls: event.routing?.fallback_calls ?? prev.fallbackCalls,
          };
        default:
          return prev;
      }
    });

    if (event.type === 'error') setError(event.message);
    // The run keeps a note server-side; nudge the notes panel to re-read.
    if (event.type === 'journal') setNotesKey((k) => k + 1);
  }, []);

  const run = async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const at = Date.now();
    setState({ ...EMPTY, stage: 'gather', startedAt: at, stageStarts: { gather: at } });
    setError('');
    setRunning(true);
    try {
      await streamDesk({ symbol, portfolio: book ? deskPortfolio(book, symbol) : undefined }, apply, controller.signal);
    } catch (e) {
      if ((e as Error)?.name === 'AbortError') return; // user stopped it, or the symbol changed
      setError(errorMessage(e));
    } finally {
      if (!controller.signal.aborted) setRunning(false);
    }
  };

  const stop = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setRunning(false);
  };

  const { context, analysts, debate, summary, rules } = state;
  const started = Boolean(context) || running;

  return (
    <div className="flex flex-col gap-4">
      {/* ---- Header and controls ---- */}
      <Panel title="Research desk" level={2} id="desk-h">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <p className="max-w-2xl text-body-sm text-fg-2">
            Four analysts read {symbol} separately. The case for strength opens and the case for
            caution answers it, then a balanced summary explains the data and how the plan&apos;s levels
            were computed. &ldquo;Your rules&rdquo; then works out what your own risk setting implies.
            Polaris looks for the AI&apos;s figures in the data it was given, and cuts a sentence when
            its figure isn&apos;t there. Small whole numbers aren&apos;t checked, and the scores are the
            AI&apos;s own reading. The desk explains. It never tells you what to do.
          </p>

          {running ? (
            <Button variant="secondary" onClick={stop}><Square size={14} /> Stop</Button>
          ) : (
            <Button variant={started ? 'secondary' : 'primary'} onClick={run}>
              <Play size={14} /> {/* A saved run's text stays the same all day, so only the numbers around it can change. */}
              {context?.saved_run ? 'Update price and rules' : started ? 'Run again' : `Run the desk on ${symbol}`}
            </Button>
          )}
        </div>

        {/* ---- Live context strip ---- */}
        {context && (
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line pt-3 text-caption text-fg-3">
            <span>
              <span className="ticker text-fg-2">{context.symbol}</span>
              {context.company !== context.symbol && ` · ${context.company}`}
            </span>
            {context.quant && (
              <span>
                Factor composite{' '}
                <span className="tabular text-fg-2">
                  {formatSigned(context.quant.composite_score)}
                </span>
              </span>
            )}
            <span>
              Paper portfolio{' '}
              <span className="tabular text-fg-2">
                {!context.portfolio.has_book ? 'empty'
                  : context.portfolio.total_equity === null ? 'Unavailable'
                  : formatMoney(context.portfolio.total_equity, context.portfolio.account_currency, 0)}
              </span>
            </span>
            {context.portfolio.existing_position && (
              <span>
                Already holding {formatQuantity(context.portfolio.existing_position.shares)}
              </span>
            )}
            {state.elapsedMs !== null && (
              <span>Took <span className="tabular text-fg-2">{formatDuration(state.elapsedMs)}</span></span>
            )}
            {context.as_of && (
              <span>
                Data as of{' '}
                <span className="tabular text-fg-2">{formatDateTime(new Date(context.as_of * 1000).toISOString())}</span>
              </span>
            )}
          </div>
        )}
        {context?.saved_run && (
          <p className="mt-2 text-caption text-fg-2">
            {context.made_at ? `The text was written ${formatDateTime(new Date(context.made_at * 1000).toISOString())}` : 'The text was written earlier today'}
            {' '}and is shared by everyone who runs {context.symbol} today. The price, the plan and your rules are from now.
          </p>
        )}
      </Panel>

      {error && (
        <div className="glass rounded-2xl flex items-start gap-3 p-5 md:p-6">
          <WifiOff size={16} className="mt-0.5 shrink-0 text-warn" />
          <p className="text-body-sm text-fg-2">{error}</p>
        </div>
      )}

      {/* The desk changed provider mid-run. Not an error — the run continued —
          but the reader deserves to know which model answered which seat. */}
      {state.failover && (
        <div className="glass rounded-2xl p-5 md:p-6">
          <p className="text-body-sm text-fg-2">{state.failover}</p>
          {state.fallbackCalls > 0 && (
            <p className="mt-1 text-caption text-fg-3">
              The backup gave <span className="tabular">{state.fallbackCalls}</span> of this run&apos;s answers.
            </p>
          )}
        </div>
      )}

      {running && state.startedAt !== null && (
        <DeskProgress
          symbol={symbol}
          stage={state.stage}
          message={state.message}
          startedAt={state.startedAt}
          stageStarts={state.stageStarts}
          analysts={analysts}
          debate={debate}
        />
      )}

      {/* ---- The run, in the order it happened ---- */}
      <AnalystCards cards={analysts} pending={running && analysts.length < 4} />

      <DebateTranscript
        turns={debate}
        pending={running && Boolean(context) && analysts.length === 4 && !summary}
      />

      {summary ? <SummaryPanel summary={summary} sources={context?.sources} engines={context?.engines ?? {}} /> : running && debate.length >= 2 && <SummaryPending />}
      {rules && <RulesPanel rules={rules} />}

      {/* ---- Notes ---- */}
      {showNotes ? (
        <DeskNotes symbol={symbol} refreshKey={notesKey} />
      ) : (
        <Button variant="secondary" className="self-center" onClick={() => { flushSync(() => setShowNotes(true)); focusDeskNotes(); }}>
          Show desk notes from past runs
        </Button>
      )}
    </div>
  );
}
