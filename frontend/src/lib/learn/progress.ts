import { useEffect, useMemo, useSyncExternalStore } from 'react';
import { getStorageUser, readStorage, writeStorage } from '../browser';

/*
 * Which lessons somebody finished, kept in this browser. Learn is open without
 * an account, so a visitor's lessons wait under a key of their own and move to
 * the first person who signs in.
 */
const KEY = 'learn';
const VISITOR = 'polaris:learn';

/** For a browser that refuses to store: what was finished since the page opened. */
let unsaved: { who: string | null; ids: string[] } = { who: null, ids: [] };

const ids = (note: string | null): string[] => {
  try {
    const list: unknown = JSON.parse(note ?? '[]');
    return Array.isArray(list) ? list.filter((id) => typeof id === 'string') : [];
  } catch {
    return [];
  }
};
const visitorNote = () => {
  try { return window.localStorage.getItem(VISITOR); } catch { return null; }
};
const saved = () => [...ids(readStorage(KEY)), ...ids(visitorNote())];

export const readFinished = () => new Set([...saved(), ...(unsaved.who === getStorageUser() ? unsaved.ids : [])]);

const listeners = new Set<() => void>();

function save(finished: string[]) {
  const note = JSON.stringify(finished);
  try {
    if (getStorageUser()) {
      writeStorage(KEY, note);
      window.localStorage.removeItem(VISITOR);
    } else {
      window.localStorage.setItem(VISITOR, note);
    }
  } catch { /* see `unsaved` */ }
  if (finished.some((id) => !saved().includes(id))) unsaved = { who: getStorageUser(), ids: finished };
  listeners.forEach((tell) => tell());
}

export const finish = (id: string) => save([...readFinished().add(id)]);

/** Moves what a visitor finished to the person who signed in. */
export function keep() {
  if (getStorageUser() && visitorNote() !== null) save([...readFinished()]);
}

const subscribe = (tell: () => void) => {
  listeners.add(tell);
  window.addEventListener('storage', tell); // another tab
  return () => { listeners.delete(tell); window.removeEventListener('storage', tell); };
};

/** The finished lessons. Empty until the browser has taken over the page. */
export function useFinished(): ReadonlySet<string> {
  const note = useSyncExternalStore(subscribe, () => [...readFinished()].join(), () => '');
  useEffect(keep, []);
  return useMemo(() => new Set(note ? note.split(',') : []), [note]);
}
