'use client';

import clsx from 'clsx';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Button } from '@/components/ui/Button';
import { PanelLeft, Send, SquarePen, X } from '@/components/ui/icons';
import { Spinner } from '@/components/ui/Spinner';
import { Tooltip } from '@/components/ui/Tooltip';
import { usePortfolioSelection } from '@/components/portfolio/selection';
import { usePortfolio } from '@/context/PortfolioContext';
import { ApiError, apiGet, errorMessage } from '@/lib/api';
import { scopeLine, streamChat, suggestionsFor } from '@/lib/assistant';
import { readStorage, useBrowserValue, useMediaQuery, writeStorage } from '@/lib/browser';
import { readChatText } from '@/lib/chatText';
import { chatPortfolio } from '@/lib/positions';
import type { ChatThread } from '@/types/chat';
import { ChatHistory } from './ChatHistory';

/** `retry` on a failed answer: asking again can help (it can't once a limit is reached). */
type ChatMessage = { role: 'user' | 'assistant'; content: string; error?: boolean; retry?: boolean };

const PANE_KEY = 'flint.assistant.chats-pane';

/** Model text is drawn as plain React text, never as HTML (lib/chatText.ts says what is kept of its formatting). */
function render(text: string): ReactNode {
  return readChatText(text).map(({ kind, parts }, i) => (
    <p key={i} className={clsx('min-h-[0.75em]', kind === 'bullet' && 'pl-4 -indent-3', kind === 'heading' && 'font-medium text-fg')}>
      {kind === 'bullet' && '• '}
      {parts.map((p, j) => (p.bold ? <strong key={j} className="font-medium text-fg">{p.text}</strong> : p.text))}
    </p>
  ));
}

export default function AIAssistant() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  // The saved chat these messages belong to; null until the first answer is kept.
  const [threadId, setThreadId] = useState<string | null>(null);
  // The chats pane: beside the chat from md up, over it on a phone. Remembered per browser.
  const wide = useMediaQuery('(min-width: 768px)');
  const storedPane = useBrowserValue(() => readStorage(PANE_KEY) === 'open', false);
  // Below sm the chat fills the screen, so it is modal: focus stays in it and the page behind can't be reached.
  const phone = !useMediaQuery('(min-width: 640px)', true);
  const [paneOverride, setPaneOverride] = useState<boolean | null>(null);
  const paneOpen = paneOverride ?? (storedPane && wide);
  const [listKey, setListKey] = useState(0);
  const titleTimer = useRef<number | undefined>(undefined);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);
  // Goes up with each question and each change of chat, so an answer still arriving for the last one is dropped.
  const turn = useRef(0);
  const panelRef = useRef<HTMLDialogElement>(null);
  const paneButtonRef = useRef<HTMLButtonElement>(null);
  const newChatRef = useRef<HTMLButtonElement>(null);
  const { book } = usePortfolio();
  const { selection } = usePortfolioSelection();
  const pathname = usePathname();
  const symbol = pathname?.startsWith('/s/') ? decodeURIComponent(pathname.split('/')[2] ?? '') || undefined : undefined;

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [messages, loading]);

  useEffect(() => () => window.clearTimeout(titleTimer.current), []);

  const setPane = (next: boolean) => {
    setPaneOverride(next);
    if (wide) writeStorage(PANE_KEY, next ? 'open' : 'closed');
  };

  const close = () => setOpen(false);

  // The native <dialog>, as in ui/Sheet: modal on a phone, beside the page from sm up.
  useEffect(() => {
    const panel = panelRef.current;
    if (!open || !panel) return;
    if (phone) panel.showModal(); else panel.show();
    inputRef.current?.focus();
    const root = document.documentElement;
    const prev = root.style.overflow;
    if (phone) root.style.overflow = 'hidden'; // a modal <dialog> doesn't stop the page behind it from scrolling
    return () => { root.style.overflow = prev; panel.close(); };
  }, [open, phone]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      // Escape in a popover or dialog over the page closes that one, not the chat beside it.
      if (e.key === 'Escape' && !e.defaultPrevented && !document.querySelector('dialog:modal:not([aria-labelledby="assistant-h"])')) close();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  // Closing gives focus back to the button, once it is on the page again: it exists only while the chat is closed.
  useEffect(() => {
    if (open) wasOpen.current = true;
    else if (wasOpen.current) launcherRef.current?.focus();
  }, [open]);

  const send = async (text?: string, e?: FormEvent) => {
    e?.preventDefault();
    const content = (text ?? input).trim().slice(0, 4000);
    if (!content || loading) return;
    const past = messages.filter((m) => !m.error);
    // Asked again after a failure: the question is there already.
    if (past.at(-1)?.role === 'user' && past.at(-1)?.content === content) past.pop();
    const next: ChatMessage[] = [...past, { role: 'user', content }];
    setMessages(next);
    setInput('');
    setLoading(true);
    const mine = ++turn.current;
    const here = () => turn.current === mine;
    const saved = (id: string | null) => {
      if (!id) return;
      if (here()) setThreadId(id);
      setListKey((k) => k + 1);
      // A new chat is named by the server just after this reply; look again for the name.
      if (!threadId) {
        window.clearTimeout(titleTimer.current);
        titleTimer.current = window.setTimeout(() => setListKey((k) => k + 1), 5000);
      }
    };
    let started = false;
    try {
      // The reply fills in as the model writes it.
      saved(await streamChat({
        messages: next.slice(-20).map(({ role, content: c }) => ({ role, content: c })),
        thread_id: threadId ?? undefined,
        symbol,
        portfolio: book ? chatPortfolio(book, symbol) : undefined,
      }, (text) => {
        if (!here()) return;
        const first = !started;
        started = true;
        setMessages((m) => (first ? [...m, { role: 'assistant', content: text }]
          : [...m.slice(0, -1), { ...m[m.length - 1], content: m[m.length - 1].content + text }]));
      }));
    } catch (err) {
      if (!here()) return;
      // The chat was deleted elsewhere: the next question starts a new one.
      if (err instanceof ApiError && err.status === 404) setThreadId(null);
      // A cut-off answer is replaced, not left half said: the server kept nothing of it either.
      const retry = !(err instanceof ApiError && err.status === 429);
      setMessages((m) => [...(started ? m.slice(0, -1) : m), { role: 'assistant', content: errorMessage(err), error: true, retry }]);
    } finally {
      if (here()) setLoading(false);
    }
  };
  /** Leaves the chat on screen. Its answer, if one is still arriving, is saved by the server and shows up in the list. */
  const leave = () => {
    setLoading(false);
    return ++turn.current;
  };
  const askAgain = () => {
    inputRef.current?.focus(); // the button goes away with the failed answer
    void send(messages.findLast((m) => m.role === 'user')?.content);
  };
  const writing = loading && messages[messages.length - 1]?.role === 'assistant';

  const newChat = () => {
    leave();
    setMessages([]);
    setThreadId(null);
    if (!wide) setPane(false);
    // Next frame: on a phone the input can't take focus until the pane over it is gone.
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  const openChat = async (id: string) => {
    const mine = leave();
    try {
      const chat = await apiGet<ChatThread>(`/api/chats/${encodeURIComponent(id)}`);
      if (turn.current !== mine) return;
      setMessages(chat.messages.map(({ role, content }) => ({ role, content })));
      setThreadId(chat.id);
    } catch (err) {
      if (turn.current !== mine) return;
      setMessages([{ role: 'assistant', content: errorMessage(err), error: true }]);
      setThreadId(null);
    }
    // On a phone the pane covers the chat, so it gets out of the way once a chat is picked.
    if (!wide) {
      setPane(false);
      paneButtonRef.current?.focus();
    }
  };

  return (
    <>
      {!open && (
        <button ref={launcherRef} type="button" onClick={() => setOpen(true)}
                className="glass-2 fixed bottom-[calc(100px+env(safe-area-inset-bottom,0px))] right-4 z-30 flex min-h-11 items-center gap-2 rounded-full px-4 text-body-sm text-fg hover:brightness-125 lg:bottom-6 lg:right-6">
          <Image src="/polaris-mark.png" alt="" width={20} height={20} />
          Ask Polaris
        </button>
      )}

      {open && (
        // 400px of chat, plus a 280px chats pane from md up when it is open.
        <dialog ref={panelRef} aria-labelledby="assistant-h" onClose={(e) => { if (!e.currentTarget.open) close(); }}
                className={clsx('glass-2 fixed inset-0 z-50 m-0 flex h-full max-h-none w-full max-w-none flex-col p-0 pt-[env(safe-area-inset-top,0px)] text-fg sm:inset-auto sm:bottom-6 sm:right-6 sm:h-[min(680px,85vh)] sm:w-[400px] sm:rounded-2xl',
                  paneOpen && 'md:w-[680px]')}>
          <div className="flex items-center gap-1 border-b border-white/10 px-2 py-2">
            <Tooltip content={paneOpen ? 'Hide chats' : 'Your chats'} placement="bottom">
              <button ref={paneButtonRef} type="button" onClick={() => setPane(!paneOpen)} aria-label={paneOpen ? 'Hide chats' : 'Show chats'}
                      aria-expanded={paneOpen} aria-controls="assistant-chats"
                      className="grid min-h-11 min-w-11 place-items-center rounded-lg text-fg-2 hover:bg-white/[0.06] hover:text-fg aria-expanded:text-fg">
                <PanelLeft size={18} />
              </button>
            </Tooltip>
            <div className="min-w-0 flex-1 px-1">
              <h2 id="assistant-h" className="text-body font-medium">Ask Polaris</h2>
              <p className="truncate text-caption text-fg-3">{scopeLine(symbol, selection.mode === 'real', Boolean(book))}</p>
            </div>
            <Tooltip content="New chat" placement="bottom">
              {/* Never disabled: it takes the focus when the last chat is deleted, and pressing it always leads to the box. */}
              <button ref={newChatRef} type="button" onClick={newChat} aria-label="New chat"
                      className="grid min-h-11 min-w-11 place-items-center rounded-lg text-fg-2 hover:bg-white/[0.06] hover:text-fg">
                <SquarePen size={18} />
              </button>
            </Tooltip>
            <button type="button" onClick={close} aria-label="Close assistant"
                    className="grid min-h-11 min-w-11 place-items-center rounded-lg text-fg-2 hover:bg-white/[0.06] hover:text-fg">
              <X />
            </button>
          </div>

          <div className="relative flex min-h-0 flex-1">
          {paneOpen && (
            <aside id="assistant-chats" aria-label="Chats"
                   className={clsx('flex flex-col overflow-y-auto px-2 py-3',
                     wide ? 'w-[280px] shrink-0 border-r border-white/10' : 'absolute inset-0 z-10 bg-ink-1')}>
              <ChatHistory currentId={threadId} refreshKey={listKey} onOpen={openChat} newChatRef={newChatRef}
                           onDeleted={(id) => { if (id === threadId) { leave(); setMessages([]); setThreadId(null); } }} />
            </aside>
          )}
          {/* Under the phone overlay the chat is out of reach, for the keyboard too. */}
          <div className="flex min-w-0 flex-1 flex-col" inert={paneOpen && !wide}>
          {/* Busy while a reply streams in, so screen readers read it once, whole. */}
          <div ref={scrollRef} aria-live="polite" aria-busy={writing} className="flex flex-1 flex-col gap-4 overflow-y-auto px-4 py-4 text-body-sm">
            {messages.length === 0 && (
              <div className="flex flex-col gap-3">
                <p className="text-fg-2">Ask about your paper portfolio, a stock or its plan. Answers are written by AI from the numbers Polaris has. Check any figure against the screen.</p>
                {suggestionsFor(pathname ?? '').map((s) => (
                  <button key={s} type="button" onClick={() => send(s)}
                          className="min-h-11 rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-left text-fg-2 hover:border-white/25 hover:text-fg">
                    {s}
                  </button>
                ))}
              </div>
            )}
            {messages.map((m, i) => (
              <div key={i} className={clsx('flex flex-col gap-1', m.role === 'user' && 'items-end')}>
                <span className="text-caption text-fg-3">{m.role === 'user' ? 'You' : 'Polaris'}</span>
                <div className={clsx('max-w-[90%] leading-6',
                  m.role === 'user' ? 'border border-line bg-white/[0.06] px-3 py-2 text-fg' : m.error ? 'text-down' : 'text-fg-2')}>
                  {render(m.content)}
                </div>
                {m.retry && !loading && <Button variant="secondary" size="sm" onClick={askAgain} className="mt-1 self-start">Ask again</Button>}
              </div>
            ))}
            {loading && !writing && (
              <p role="status" className="flex items-center gap-2 text-fg-3">
                <Spinner size={24} /> Reading the live data
              </p>
            )}
          </div>

          <form onSubmit={(e) => send(undefined, e)} className="border-t border-line p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))]">
            <div className="flex items-end gap-2">
              <label htmlFor="assistant-input" className="sr-only">Message</label>
              <textarea id="assistant-input" ref={inputRef} rows={1} value={input} maxLength={4000}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void send(); } }}
                        placeholder="Ask about a ticker, your risk, a plan"
                        className="max-h-32 min-h-11 flex-1 resize-none rounded-lg border border-white/15 bg-black/30 px-3 py-2.5 text-body text-fg placeholder:text-fg-3 focus-visible:border-fg lg:text-body-sm" />
              <button type="submit" disabled={!input.trim() || loading} aria-label="Send"
                      className="grid min-h-11 min-w-11 place-items-center rounded-lg bg-fg text-ink-0 disabled:opacity-40">
                <Send size={16} />
              </button>
            </div>
            <p className="mt-2 text-caption text-fg-3">Educational analysis on paper trades, not financial advice.</p>
          </form>
          </div>
          </div>
        </dialog>
      )}
    </>
  );
}
