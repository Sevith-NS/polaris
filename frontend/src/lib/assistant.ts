// Ask Polaris: asking a question, and what the chat says about itself.

import { ApiError, apiStream } from './api';
import type { chatPortfolio } from './positions';
import { readSseStream } from './sse';
import type { ChatEvent, ChatRole } from '../types/chat';

export interface ChatRequest {
  messages: { role: ChatRole; content: string }[];
  thread_id?: string;
  symbol?: string;
  /** Left out when the paper book isn't known, so the chat never takes it for an empty one. */
  portfolio?: ReturnType<typeof chatPortfolio>;
}

/**
 * Ask one question, handing over the answer as it is written. Resolves with the
 * saved chat's id (null when it couldn't be saved) once the answer is complete,
 * and rejects when the API refuses, fails, or the stream stops before `done`.
 */
export async function streamChat(req: ChatRequest, onText: (text: string) => void): Promise<string | null> {
  let end: Exclude<ChatEvent, { type: 'delta' }> | undefined;
  const res = await apiStream('/api/ai-chat', { ...req, stream: true });
  await readSseStream<ChatEvent>(res, (event) => {
    if (event.type === 'delta') onText(event.text);
    else end ??= event;
  }).catch(() => { /* The connection was lost. Whether `done` came first is what counts. */ });
  if (!end) throw new ApiError('The answer was cut off before it finished. Ask again.', 0, 'cut_off');
  if (end.type === 'error') throw new ApiError(end.message, 503, 'unavailable');
  return end.thread_id;
}

const ON_A_SYMBOL = ['Explain this trade plan in plain words', 'What would make this setup wrong?', 'What are the main risks here?'];
const ON_THE_PORTFOLIO = ['How risky is my paper portfolio right now?', 'Which holding adds the most risk to my paper portfolio?', 'How spread out is my paper portfolio?'];
const ELSEWHERE = ['What does a stop loss do?', 'How do support and resistance work?', 'What does volatility tell me about a stock?'];

/** Questions to start with, about what is on screen. */
export function suggestionsFor(pathname: string): string[] {
  if (pathname.startsWith('/s/')) return ON_A_SYMBOL;
  return /\/(home|portfolio)(\/|$)/.test(pathname) ? ON_THE_PORTFOLIO : ELSEWHERE;
}

/** What the chat can see. It is sent the paper portfolio only, once it has loaded, also while a real one is on screen. */
export function scopeLine(symbol: string | undefined, realOnScreen: boolean, loaded: boolean): string {
  if (!loaded) return symbol ? `${symbol}, without your paper portfolio` : 'Can’t see your paper portfolio yet';
  if (symbol) return `Your paper portfolio and ${symbol}`;
  return `${realOnScreen ? 'Only sees' : 'Sees'} your paper portfolio`;
}
