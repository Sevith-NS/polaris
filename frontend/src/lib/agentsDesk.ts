// Client for the research desk (backend/agents_desk.py). A run is a POST, because
// the paper portfolio travels in the body, answered as a stream of events.

import { ApiError, apiDelete, apiGet, apiPost, apiStream } from './api';
import { formatList } from './format';
import type { deskPortfolio } from './positions';
import { readSseStream } from './sse';
import type { DeskEvent, JournalResponse } from '../types/agents';

export interface DeskRunRequest {
  symbol: string;
  portfolio?: ReturnType<typeof deskPortfolio>;
}

/**
 * Stream one desk run, invoking `onEvent` per agent turn. Resolves when the run
 * has ended, and rejects if the stream stops before that. Aborting via `signal`
 * rejects with an AbortError, which callers swallow: a user who navigated away
 * or hit Stop does not need an error panel.
 */
export async function streamDesk(
  req: DeskRunRequest,
  onEvent: (event: DeskEvent) => void,
  signal?: AbortSignal,
): Promise<void> {
  let ended = false;
  await readSseStream<DeskEvent>(await apiStream('/api/agents/run', { ...req, stream: true }, signal), (event) => {
    ended ||= event.type === 'done' || event.type === 'error';
    onEvent(event);
  });
  if (!ended) throw new ApiError('The run was cut off before it finished. Run the desk again.', 0, 'cut_off');
}

export function fetchJournal(symbol?: string, limit = 60): Promise<JournalResponse> {
  const params = new URLSearchParams({ limit: String(limit) });
  if (symbol) params.set('symbol', symbol);
  return apiGet<JournalResponse>(`/api/journal?${params}`);
}

export const deleteJournalEntry = (id: string) => apiDelete(`/api/journal/${encodeURIComponent(id)}`);

/** Deletes are soft for 30 days; this brings one back. */
export const restoreJournalEntry = (id: string) => apiPost(`/api/journal/${encodeURIComponent(id)}/restore`, {});

const ENGINE_WORDS: Record<string, string> = {
  fundamentals: 'company accounts', technical: 'price trend', quant: 'plan levels',
  news: 'news headlines', ml: 'headline tone',
};

/** One line on the data a run went without, or null when it had everything. */
export function missingData(engines: Record<string, boolean>): string | null {
  const down = Object.keys(engines).filter((name) => !engines[name]).map((name) => ENGINE_WORDS[name] ?? name);
  return down.length ? `The AI had no data for ${formatList(down)}.` : null;
}
