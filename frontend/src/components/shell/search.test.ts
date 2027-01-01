import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup as html } from 'react-dom/server';
import { AppRouterContext, type AppRouterInstance } from 'next/dist/shared/lib/app-router-context.shared-runtime';
import { ToastProvider } from '@/components/ui/Toast';
import { setStorageUser } from '@/lib/browser';
import { CommandPalette, rememberSymbol } from './CommandPalette';
import { PAGES } from '@/lib/pages';

const palette = () => html(h(AppRouterContext.Provider, { value: {} as AppRouterInstance },
  h(ToastProvider, null, h(CommandPalette, { open: true, onClose: () => {} }))));
const options = (markup: string) => [...markup.matchAll(/role="option"[^>]*>(?:<span[^>]*>)*([^<]+)/g)].map((m) => m[1]);
const groups = (markup: string) => [...markup.matchAll(/role="group" aria-label="([^"]+)"/g)].map((m) => m[1]);

test('search says what it searches, and an empty box lists the pages', () => {
  const markup = palette();
  assert.match(markup, /<dialog[^>]*aria-label="Search symbols and pages"/);
  assert.deepEqual(groups(markup), ['Go to']);
  assert.equal(options(markup)[0], 'Home');
  assert.equal(options(markup).length, PAGES.length);
});

test('recent symbols come before the pages, numbered as one list', () => {
  const kept = new Map<string, string>();
  Object.assign(globalThis, { window: { localStorage: { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => kept.set(k, v) } } });
  try {
    setStorageUser('u1');
    rememberSymbol('INFY.NS');
    rememberSymbol('AAPL');
    const markup = palette();
    assert.deepEqual(groups(markup), ['Recent', 'Go to']);
    assert.deepEqual(options(markup).slice(0, 3), ['AAPL', 'INFY.NS', 'Home']);
    assert.deepEqual([...markup.matchAll(/id="[^"]*-(\d+)" role="option"/g)].map((m) => Number(m[1])), Array.from({ length: PAGES.length + 2 }, (_, i) => i));
    assert.equal(markup.match(/Watchlist<\/button>/g)?.length, 2); // symbols only
  } finally {
    Reflect.deleteProperty(globalThis, 'window');
  }
});
