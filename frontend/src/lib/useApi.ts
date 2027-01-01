'use client';

import { useCallback, useEffect, useEffectEvent, useState, useSyncExternalStore } from 'react';
import { apiGet } from './api';
import { allClosed } from './sessions';

export type ApiState<T> = {
  data: T | undefined;
  error: unknown;
  loading: boolean;
  /** When `data` arrived. Next to an `error`, how old the numbers on screen are. */
  updatedAt: number | null;
  reload: () => void;
};

/*
 * One store for every GET made through useApi, keyed by path (T8.6):
 *  - one request per path at a time, however many components ask for it;
 *  - a view that comes back shows its last data at once while a quiet refresh
 *    runs (no blank flash, no spinner over known data);
 *  - every reader of a path sees the same answer, so a reload in one place, or
 *    an `optimistic` write, updates them all.
 * Browser memory only; UserStorage clears it when a different user signs in.
 */
type Entry = { data?: unknown; /** When `data` arrived. */ at: number | null; error: unknown; loading: boolean };

const entries = new Map<string, Entry>();
const flights = new Map<string, Promise<void>>();
const readers = new Map<string, number>();
const listeners = new Set<() => void>();
const MAX_ENTRIES = 150;
/** The API has 45 s (app/api/backend). Past this, the connection itself is hung. */
const TIMEOUT_MS = 60_000;
/** Prices don't move while their market is closed, so asking this often is enough. */
const CLOSED_MS = 10 * 60_000;
let owner: string | null = null;
let version = 0;

function put(path: string, entry: Entry) {
  entries.delete(path); // Map order is the eviction order: re-insert as newest
  entries.set(path, entry);
  for (const p of entries.keys()) {
    if (entries.size <= MAX_ENTRIES) break;
    if (!readers.get(p) && !flights.has(p)) entries.delete(p);
  }
  version += 1;
  listeners.forEach((l) => l());
}

/** What the store holds for `path`, if anything. */
export function cached<T>(path: string): (Entry & { data?: T }) | undefined {
  return entries.get(path) as (Entry & { data?: T }) | undefined;
}

/**
 * Fetch `path` into the store. Joins a request already running for it, unless
 * `force`: a reload after a write must not take an answer that started before it.
 */
export function refresh(path: string, force = false): Promise<void> {
  const running = flights.get(path);
  if (running && !force) return running;
  const flight: Promise<void> = apiGet(path, AbortSignal.timeout(TIMEOUT_MS)).then(
    (data) => {
      if (flights.get(path) !== flight) return; // superseded or cleared
      flights.delete(path);
      put(path, { data, at: Date.now(), error: null, loading: false });
    },
    (error: unknown) => {
      if (flights.get(path) !== flight) return;
      flights.delete(path);
      const last = entries.get(path); // keep the last good data, and when it arrived
      put(path, { data: last?.data, at: last?.at ?? null, error, loading: false });
    },
  );
  flights.set(path, flight);
  const last = entries.get(path);
  // With only an error on screen, a poll is quiet: the error stays until there's something better, and isn't announced again.
  const quiet = !force && last !== undefined && last.error !== null && last.data === undefined;
  put(path, { ...(last ?? { at: null, error: null }), loading: !quiet });
  return flight;
}

/**
 * Show a write before the server confirms it: `update` changes the cached data
 * for `path` at once, `write` runs, and `path` reloads either way so the server
 * has the last word. On failure the change is undone at once and the error is
 * re-thrown for the caller to show.
 */
export async function optimistic<T>(path: string, update: (data: T) => T, write: () => Promise<unknown>): Promise<void> {
  const before = entries.get(path);
  flights.delete(path); // an answer already on its way predates this write
  if (before?.data !== undefined) put(path, { ...before, data: update(before.data as T) });
  try {
    await write();
  } catch (err) {
    if (before) put(path, { ...(entries.get(path) ?? before), data: before.data });
    throw err;
  } finally {
    void refresh(path, true);
  }
}

/** Call while rendering for the signed-in user: another user's answers are dropped. */
export function setApiCacheUser(userId: string | null) {
  if (owner !== null && owner !== userId) {
    entries.clear();
    flights.clear();
  }
  owner = userId;
}

/** Keep `path` loaded for one reader, and fresh when `refreshMs` is given. Returns how to stop. */
export function watch(path: string, { refreshMs, markets, freshMs = 0 }: {
  refreshMs?: number; markets?: () => string[]; freshMs?: number;
} = {}): () => void {
  const age = () => Date.now() - (entries.get(path)?.at ?? 0);
  readers.set(path, (readers.get(path) ?? 0) + 1);
  if (age() >= freshMs) void refresh(path);

  const poll = () => {
    if (!refreshMs || document.visibilityState !== 'visible') return;
    const pace = allClosed(markets?.() ?? []) ? Math.max(CLOSED_MS, refreshMs) : refreshMs;
    // Half a turn of slack, because an answer always arrives a moment after its turn.
    if (age() >= pace - refreshMs / 2) void refresh(path);
  };
  const id = refreshMs ? window.setInterval(poll, refreshMs) : undefined;
  if (refreshMs) document.addEventListener('visibilitychange', poll); // back on this tab: old numbers go at once

  return () => {
    if (refreshMs) document.removeEventListener('visibilitychange', poll);
    window.clearInterval(id);
    const left = (readers.get(path) ?? 1) - 1;
    if (left > 0) readers.set(path, left);
    else {
      readers.delete(path);
      if (entries.get(path)?.data === undefined) entries.delete(path); // an old error is no reason to wait on return
    }
  };
}

/** Nothing has come back yet. A failure is an answer too, so asking again never takes away what is on screen. */
export const isFirst = (s: Pick<ApiState<unknown>, 'data' | 'error' | 'loading'>) => s.loading && s.data === undefined && s.error === null;

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => { listeners.delete(l); };
};

const stateOf = <T>(entry: Entry | undefined) => ({
  data: entry?.data as T | undefined, error: entry?.error ?? null, loading: entry?.loading ?? true, updatedAt: entry?.at ?? null,
});

type Options = {
  /** Ask again this often while the tab is visible. */
  refreshMs?: number;
  /** The exchanges the answer is about (lib/sessions.ts). While all of them are closed, ask every 10 minutes. */
  markets?: string[];
  /** A view that opens reuses an answer this young. */
  freshMs?: number;
};

/**
 * Load one GET endpoint through the shared store. Pass `null` to skip. A reload
 * keeps the last good data on screen; a different path never shows the
 * previous path's data.
 */
export function useApi<T>(path: string | null, { refreshMs, markets, freshMs }: Options = {}): ApiState<T> {
  const entry = useSyncExternalStore(subscribe, () => (path === null ? undefined : entries.get(path)), () => undefined);
  const marketsNow = useEffectEvent(() => markets ?? []);

  useEffect(
    () => (path === null ? undefined : watch(path, { refreshMs, freshMs, markets: () => marketsNow() })),
    [path, refreshMs, freshMs],
  );

  const reload = useCallback(() => { if (path !== null) void refresh(path, true); }, [path]);
  const state = stateOf<T>(entry);
  return { ...state, loading: path !== null && state.loading, reload };
}

/** The same for several endpoints at once. Each has its own answer, error and last good data. */
export function useApiAll<T>(paths: string[], { refreshMs, freshMs }: Omit<Options, 'markets'> = {}) {
  const key = paths.join('\n');
  const seen = useSyncExternalStore(subscribe, () => version, () => -1); // -1: the server holds no answers

  useEffect(() => {
    const stops = key ? key.split('\n').map((path) => watch(path, { refreshMs, freshMs })) : [];
    return () => stops.forEach((stop) => stop());
  }, [key, refreshMs, freshMs]);

  const reload = useCallback(() => { if (key) key.split('\n').forEach((path) => void refresh(path, true)); }, [key]);
  return { states: paths.map((path) => stateOf<T>(seen === -1 ? undefined : entries.get(path))), reload };
}

/**
 * An answer with `gaps`, from a server that was busy or had only just started, is
 * asked for once more after 10 seconds. Given the `answer`, it's asked for again
 * after each one until it has no gaps.
 */
export function useAskAgain(gaps: boolean, reload: () => void, answer?: unknown) {
  useEffect(() => {
    if (!gaps) return;
    const id = window.setTimeout(reload, 10_000);
    return () => window.clearTimeout(id);
  }, [gaps, reload, answer]);
}

/**
 * Run a POST as a query. It runs again when `key` changes: the whole body, unless
 * the caller names the part that matters (a price in the body can move all day).
 */
export function usePostQuery<T>(
  path: string | null, body: unknown, post: (p: string, b: unknown) => Promise<T>, key = JSON.stringify(body ?? null),
): ApiState<T> {
  const [nonce, setNonce] = useState(0);
  const run = `${path}#${key}#${nonce}`;
  const [result, setResult] = useState<{ run: string; key: string; data?: T; at: number | null; error: unknown }>(
    { run: '', key: '', at: null, error: null });
  const send = useEffectEvent((to: string) => post(to, body));

  useEffect(() => {
    if (path === null) return;
    let cancelled = false;
    send(path)
      .then((data) => { if (!cancelled) setResult({ run, key, data, at: Date.now(), error: null }); })
      .catch((error) => {
        if (!cancelled) setResult((prev) => ({ run, key, error, ...(prev.key === key ? { data: prev.data, at: prev.at } : { at: null }) }));
      });
    return () => { cancelled = true; };
  }, [path, key, run]);

  const reload = useCallback(() => setNonce((n) => n + 1), []);
  const current = result.key === key;
  return {
    data: current ? result.data : undefined,
    error: current ? result.error : null,
    loading: path !== null && result.run !== run,
    updatedAt: current ? result.at : null,
    reload,
  };
}
