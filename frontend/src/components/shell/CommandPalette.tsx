'use client';

import clsx from 'clsx';
import { useRouter } from 'next/navigation';
import { useEffect, useEffectEvent, useId, useRef, useState } from 'react';
import { useToast } from '@/components/ui/Toast';
import { errorMessage } from '@/lib/api';
import { readStorage, writeStorage } from '@/lib/browser';
import { isPageName, matchPages, type Page } from '@/lib/pages';
import { toOption, useSymbolSearch, type SymbolOption } from '@/lib/useSymbolSearch';
import { addToWatchlist, useWatchlists } from '@/lib/watchlist';
import { Search, X } from '@/components/ui/icons';

// Recent searches are the signed-in user's own: lib/browser namespaces the
// key by user id and clears other users' entries on sign-in.
const RECENT_KEY = 'recent-symbols.v1';

function readRecent(): string[] {
  try {
    const v = JSON.parse(readStorage(RECENT_KEY) ?? '[]');
    return Array.isArray(v) ? v.filter((s) => typeof s === 'string').slice(0, 6) : [];
  } catch {
    return [];
  }
}

export function rememberSymbol(symbol: string) {
  const next = [symbol, ...readRecent().filter((s) => s !== symbol)].slice(0, 6);
  writeStorage(RECENT_KEY, JSON.stringify(next));
}

type Option = { id: string; symbol: SymbolOption; page?: undefined } | { id: string; page: Page; symbol?: undefined };

/**
 * Search, the way into every symbol and page. A combobox inside a native modal
 * dialog: arrow keys move, Enter opens, Shift+Enter adds a symbol to the
 * watchlist, Escape closes and returns focus. Each symbol also has a
 * "+ Watchlist" button for pointer and touch (kept out of the tab order: the
 * combobox owns focus).
 */
export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();
  const hintId = useId();
  const toast = useToast();
  const [query, setQuery] = useState('');
  const [chosen, setChosen] = useState<string | null>(null); // the option the arrow keys or the pointer are on
  const [adding, setAdding] = useState<string | null>(null);
  const [addError, setAddError] = useState('');
  const [added, setAdded] = useState('');
  const held = useRef<'open' | 'add' | null>(null);
  const { results, status, error } = useSymbolSearch(query);
  const lists = useWatchlists(open);
  const watchlist = lists.data?.watchlists[0];

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (open && !el.open) {
      el.showModal();
      inputRef.current?.focus();
    }
    if (!open && el.open) el.close();
  }, [open]);

  // Read on render while open: recents are a small, local convenience.
  const recent = open ? readRecent() : [];
  const typed = query.trim();
  const symbols: Option[] = (typed ? results.map(toOption) : recent.map((s): SymbolOption => ({ symbol: s }))).map((symbol) => ({ id: `s:${symbol.symbol}`, symbol }));
  const pages: Option[] = matchPages(query).map((page) => ({ id: page.href, page }));
  // Symbols come first, except when a page's whole name was typed.
  const named = isPageName(query);
  const groups = [{ label: typed ? 'Symbols' : 'Recent', items: symbols }, { label: 'Go to', items: pages }].filter((g) => g.items.length);
  if (named) groups.reverse();
  const options = groups.flatMap((g) => g.items);
  const picked = options.findIndex((o) => o.id === chosen);
  // Pages are found at once and symbols a moment later, so nothing is picked until it's clear what comes first.
  const waiting = Boolean(typed) && status === 'loading' && !named && picked < 0;
  const current = waiting ? -1 : Math.max(picked, 0);
  const ticker = /\s/.test(typed) ? '' : typed.toUpperCase(); // no symbol has a space in it
  const inWatchlist = (symbol: string) => Boolean(watchlist?.symbols.includes(symbol));

  const addToList = async (symbol: string) => {
    if (inWatchlist(symbol) || adding) return;
    setAdding(symbol);
    setAddError('');
    try {
      await addToWatchlist(symbol, watchlist?.id);
      const message = `Added ${symbol} to your watchlist`;
      setAdded(message);
      toast.show({ message });
    } catch (err) {
      const message = `Couldn't add ${symbol} to your watchlist. ${errorMessage(err)}`;
      // A toast is behind the blur while search is open.
      if (dialogRef.current?.open) setAddError(message);
      else toast.show({ message, tone: 'error' });
    } finally {
      setAdding(null);
    }
  };

  const go = (href: string) => {
    onClose();
    setQuery('');
    setChosen(null);
    router.push(href);
  };
  const goToSymbol = (symbol: string) => {
    rememberSymbol(symbol);
    go(`/s/${encodeURIComponent(symbol)}`);
  };

  const act = (add: boolean) => {
    const option = options[Math.max(current, 0)];
    if (option?.page) {
      if (!add) go(option.page.href);
      return;
    }
    const symbol = option?.symbol.symbol ?? ticker;
    if (!symbol) return;
    if (add) void addToList(symbol);
    else goToSymbol(symbol);
  };

  // An Enter pressed while waiting counts once the symbols are in. If they never come, it doesn't open a page instead.
  const settle = useEffectEvent(() => {
    const press = held.current;
    held.current = null;
    if (press && open && (status === 'idle' || !options.length)) act(press === 'add');
  });
  useEffect(() => { if (!waiting) settle(); }, [waiting]);

  const move = (to: number) => {
    const next = Math.min(Math.max(to, 0), options.length - 1);
    setChosen(options[next]?.id ?? null);
    document.getElementById(`${listId}-${next}`)?.scrollIntoView({ block: 'nearest' });
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); move(current + 1); }
    if (e.key === 'ArrowUp') { e.preventDefault(); move(current - 1); }
    if (e.key === 'Enter') {
      e.preventDefault();
      if (waiting) held.current = e.shiftKey ? 'add' : 'open';
      else act(e.shiftKey);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      onClose={() => { setAddError(''); onClose(); }}
      onClick={(e) => { if (e.target === dialogRef.current) onClose(); }}
      aria-label="Search symbols and pages"
      // sm:bottom-auto: a modal dialog is pinned top and bottom by default, so
      // without it the box stretches to max-height instead of fitting results.
      className="glass-2 m-0 h-[100dvh] max-h-none w-full max-w-none flex-col overflow-hidden p-0 text-fg backdrop:bg-black/60 backdrop:backdrop-blur-sm open:flex sm:bottom-auto sm:mx-auto sm:mt-[12vh] sm:h-auto sm:max-h-[70vh] sm:w-[min(40rem,calc(100vw-2rem))] sm:rounded-2xl"
    >
      {/* Focus shows on the row's bottom edge, inside the dialog; the field's
          own ring would be drawn outside it and over the dialog border. */}
      <div className="flex shrink-0 items-center gap-2 border-b border-white/10 px-4 focus-within:border-fg">
        <Search className="shrink-0 text-fg-3" />
        <input
          ref={inputRef}
          role="combobox"
          aria-expanded={options.length > 0}
          aria-controls={listId}
          aria-activedescendant={options[current] ? `${listId}-${current}` : undefined}
          aria-autocomplete="list"
          aria-describedby={hintId}
          value={query}
          onChange={(e) => { setQuery(e.target.value); setChosen(null); setAddError(''); setAdded(''); held.current = null; }}
          onKeyDown={onKeyDown}
          placeholder="Search symbols and pages"
          maxLength={64}
          autoComplete="off"
          spellCheck={false}
          className="min-h-14 w-full min-w-0 bg-transparent text-body text-fg outline-none focus-visible:outline-none placeholder:text-fg-3"
        />
        <button type="button" onClick={onClose} aria-label="Close search"
                className="grid min-h-11 min-w-11 place-items-center text-fg-2 hover:text-fg">
          <X />
        </button>
      </div>

      {addError && <p role="alert" className="shrink-0 border-b border-white/10 px-4 py-3 text-body-sm text-down">{addError}</p>}

      {/* The toast that says so is behind this dialog, where a screen reader doesn't read it. */}
      <p role="status" className="sr-only">{added}</p>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {!typed && !recent.length && (
          <p className="px-4 pb-1 pt-3 text-caption text-fg-3">Type a name or ticker, such as Reliance, AAPL or BTC-USD.</p>
        )}
        {typed && status === 'error' && <p role="alert" className="px-4 py-3 text-body-sm text-down">{error}</p>}
        {typed && status === 'loading' && !results.length && <p role="status" className="px-4 py-3 text-body-sm text-fg-3">Searching</p>}
        {typed && status === 'idle' && !options.length && (
          <p role="status" className="px-4 py-3 text-body-sm text-fg-2">
            {ticker
              ? <>No matches. Press Enter to open <span className="ticker">{ticker}</span> directly.</>
              : 'No matches. Try a shorter name, a ticker or the name of a page.'}
          </p>
        )}
        <div id={listId} role="listbox" aria-label="Results" className="py-1">
          {groups.map(({ label, items }) => (
            <div key={label} role="group" aria-label={label}>
              <p aria-hidden="true" className="px-4 pb-1 pt-3 text-caption text-fg-3">{label}</p>
              {items.map((o) => {
                const i = options.indexOf(o);
                return (
                  // Scrolled to with the arrow keys, a row leaves room for its group's label.
                  <div key={o.id} id={`${listId}-${i}`} role="option" aria-selected={i === current}
                       // Not mouseenter, which also fires when the list scrolls under a still pointer.
                       onMouseMove={() => { if (o.id !== chosen) setChosen(o.id); }}
                       onMouseDown={(e) => { e.preventDefault(); if (o.page) go(o.page.href); else goToSymbol(o.symbol.symbol); }}
                       className={clsx('flex min-h-12 scroll-mt-9 cursor-pointer items-center justify-between gap-3 px-4 py-2',
                         i === current ? 'bg-white/[0.06]' : '')}>
                    {o.page ? <PageRow page={o.page} /> : (
                      <SymbolRow option={o.symbol} listed={inWatchlist(o.symbol.symbol)} adding={adding === o.symbol.symbol}
                                 onAdd={() => void addToList(o.symbol.symbol)} />
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
      {/* Hidden on phones (no Shift key); still read out through aria-describedby. */}
      <p id={hintId} className="hidden shrink-0 border-t border-white/10 px-4 py-2 text-caption text-fg-3 sm:block">
        Enter opens a symbol or page. Shift+Enter adds a symbol to your watchlist.
      </p>
    </dialog>
  );
}

function PageRow({ page }: { page: Page }) {
  return (
    <>
      <span className="text-body-sm">{page.label}</span>
      {page.section && <span className="text-caption text-fg-3">{page.section}</span>}
    </>
  );
}

function SymbolRow({ option: o, listed, adding, onAdd }: { option: SymbolOption; listed: boolean; adding: boolean; onAdd: () => void }) {
  return (
    <>
      {/* Phones: type and exchange drop to a second line so the name keeps its width. */}
      <span className="flex min-w-0 flex-1 flex-col gap-0.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <span className="flex min-w-0 items-baseline gap-3">
          <span className="ticker shrink-0 text-body-sm">{o.symbol}</span>
          {o.name && <span className="truncate text-body-sm text-fg-2">{o.name}</span>}
        </span>
        {o.meta && <span className="truncate text-caption text-fg-3 sm:shrink-0">{o.meta}</span>}
      </span>
      {listed ? (
        <span className="shrink-0 text-caption text-fg-3">In watchlist</span>
      ) : (
        <button type="button" tabIndex={-1} aria-label={`Add ${o.symbol} to watchlist`}
                // Own mousedown so the row's "open" doesn't fire as well.
                onMouseDown={(e) => { e.preventDefault(); e.stopPropagation(); onAdd(); }}
                className="min-h-11 shrink-0 rounded-sm border border-white/15 px-2.5 text-caption text-fg-2 hover:border-white/30 hover:text-fg">
          {adding ? 'Adding' : '+ Watchlist'}
        </button>
      )}
    </>
  );
}
