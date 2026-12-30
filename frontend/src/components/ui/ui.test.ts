import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement as h, type ReactElement } from 'react';
import { renderToStaticMarkup as html } from 'react-dom/server';
import { PathnameContext, SearchParamsContext } from 'next/dist/shared/lib/hooks-client-context.shared-runtime';
import { Button } from './Button';
import { Change } from './Change';
import { Dialog } from './Dialog';
import { Field } from './Field';
import { Price } from './Price';
import { SortHeader, SortPicker } from './SortHeader';
import { Skeleton, StaleNote } from './States';
import { SyncBadge } from './SyncBadge';
import { LinkTabs } from './Tabs';
import { Tone } from './Tone';

/** What a screen reader reads: the text, without the parts hidden from it. */
const spoken = (el: ReactElement) => {
  const markup = html(el);
  assert.ok(!markup.includes('aria-label'), 'a label on a plain span is ignored by most screen readers');
  return markup.replace(/<span aria-hidden="true"[^>]*>.*?<\/span>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
};

test('a change is read out with its direction and numbers', () => {
  assert.equal(spoken(h(Change, { amount: 1200, pct: 2.5, currency: 'INR' })), 'Up +₹1,200.00 (+2.50%)');
  assert.equal(spoken(h(Change, { pct: -1.25 })), 'Down −1.25%');
  assert.equal(spoken(h(Change, { pct: 28.51, digits: 1 })), 'Up +28.5%');
  assert.equal(spoken(h(Change, { amount: 1200, pct: 2.5, currency: 'INR', digits: 0 })), 'Up +₹1,200 (+2.50%)');
  assert.equal(spoken(h(Change, { pct: 0 })), '0.00%');
  assert.equal(spoken(h(Change, { pct: null })), 'Unavailable');
});

test('a first price has no flash, and only one price on a page is read out as it changes', () => {
  assert.equal(html(h(Price, { value: 1420.5, currency: 'INR' })), '<span><span>₹1,420.50</span></span>');
  assert.match(html(h(Price, { value: '0.04322', currency: 'USD', announce: true })), /^<span aria-live="polite"><span>\$0\.04322<\/span><\/span>$/);
  assert.equal(spoken(h(Price, { value: null, currency: 'INR' })), 'Unavailable');
});

test('a sorted heading says which way, and the others stay quiet', () => {
  const head = (sort: { key: string; dir: 'asc' | 'desc' } | null) => html(h(SortHeader, { id: 'value', sort, onSort: () => {}, children: 'Value' }));
  assert.match(head({ key: 'value', dir: 'desc' }), /aria-sort="descending"/);
  assert.match(head({ key: 'value', dir: 'asc' }), /aria-sort="ascending"/);
  assert.ok(!head({ key: 'pnl', dir: 'asc' }).includes('aria-sort') && !head(null).includes('aria-sort'));
});

test('the sort picker on a phone says what the list is sorted by', () => {
  const columns = [{ id: 'symbol', label: 'Symbol', first: 'asc' as const }, { id: 'value', label: 'Value' }];
  const picker = (sort: { key: string; dir: 'asc' | 'desc' } | null) => html(h(SortPicker, { columns, sort, onSort: () => {} })).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  assert.equal(picker(null), 'Sort by Usual order');
  assert.equal(picker({ key: 'value', dir: 'desc' }), 'Sort by Value, highest first');
});

test('a tone is its word, without a number on a scale nobody knows', () => {
  assert.equal(spoken(h(Tone, { score: 0.4 })), 'Positive');
  assert.equal(spoken(h(Tone, { score: -0.4 })), 'Negative');
  assert.equal(spoken(h(Tone, { score: 0.01 })), 'Neutral');
});

test('a button that is working keeps keyboard focus and ignores presses', () => {
  let pressed = 0;
  const press = (props: { loading?: boolean }) => {
    let stopped = false;
    const el = Button({ ...props, onClick: () => { pressed += 1; }, children: 'Save' });
    el.props.onClick({ preventDefault: () => { stopped = true; } });
    return stopped;
  };
  assert.equal(press({ loading: true }), true); // stopped, so a form isn't sent twice either
  assert.equal(pressed, 0);
  assert.equal(press({}), false);
  assert.equal(pressed, 1);

  const working = html(h(Button, { loading: true, children: 'Save' }));
  assert.match(working, /aria-disabled="true"/);
  assert.match(working, /aria-busy="true"/);
  assert.doesNotMatch(working, / disabled=""/); // a disabled button drops focus to the top of the page
  assert.match(html(h(Button, { disabled: true, children: 'Save' })), / disabled=""/);
});

const selected = (path: string, query: string, exact: boolean) => {
  const tabs = [{ href: '/s/AAPL', label: 'Overview' }, { href: '/s/AAPL?tab=news', label: 'News' }];
  const markup = html(h(PathnameContext.Provider, { value: path },
    h(SearchParamsContext.Provider, { value: new URLSearchParams(query) }, h(LinkTabs, { tabs, label: 'Sections', exact }))));
  return [...markup.matchAll(/<a [^>]*aria-current="page"[^>]*>([^<]+)/g)].map((m) => m[1]);
};

test('only the tab whose whole address matches is selected', () => {
  assert.deepEqual(selected('/s/AAPL', 'tab=news', true), ['News']);
  assert.deepEqual(selected('/s/AAPL', '', true), ['Overview']);
});

test('numbers that could not be refreshed say when they are from', () => {
  const reload = () => {};
  const at = Date.parse('2026-12-24T06:02:00Z');
  const failed = { data: { price: 1 }, error: new Error('down'), loading: false, updatedAt: at, reload };
  const note = html(h(StaleNote, { state: failed }));
  assert.match(note, /couldn(’|&#x27;)t get newer numbers/i);
  assert.match(note, /24 Dec, \d\d:\d\d/);
  assert.match(note, /Try again/);
  assert.equal(html(h(StaleNote, { state: { ...failed, error: null } })), ''); // all is well
  assert.equal(html(h(StaleNote, { state: { ...failed, data: undefined, updatedAt: null } })), ''); // nothing to call old: the error box is shown instead
});

test('a placeholder keeps the height it is given', () => {
  // Tailwind writes h-10 before h-3, so a default height class would win over it.
  assert.doesNotMatch(html(h(Skeleton, { className: 'h-10 w-20' })), /\bh-3\b/);
});

test('a field reads its error out when it appears, also when focus is on the button', () => {
  const field = (error: string | null) => html(h(Field, { id: 'name', label: 'Name', hint: 'Up to 40 characters.', error, children: null }));
  assert.match(field('That name is taken.'), /<p id="name-error" role="alert"[^>]*>That name is taken\.<\/p>/);
  assert.doesNotMatch(field(null), /role="alert"/);
});

test('an old-data note says what is old', () => {
  const state = { data: [], error: new Error('down'), loading: false, updatedAt: Date.UTC(2026, 11, 24, 6), reload: () => {} };
  assert.match(spoken(h(StaleNote, { state })), /^We couldn’t get newer numbers\./);
  assert.match(spoken(h(StaleNote, { state, what: 'headlines' })), /^We couldn’t get newer headlines\./);
});

test('a broker’s state can stand alone where its name is already beside it', () => {
  assert.equal(spoken(h(SyncBadge, { broker: 'Groww', status: 'connected', lastSyncedAt: null })), 'Groww Connected');
  const alone = h(SyncBadge, { status: 'needs_reconnect', lastSyncedAt: null });
  assert.equal(spoken(alone), 'Needs reconnect');
  assert.ok(!html(alone).includes('·')); // nothing to separate
});

test('two dialogs on one page each carry their own name', () => {
  const markup = html(h('div', null, ...['Rename list', 'Delete list'].map((title) =>
    h(Dialog, { key: title, open: true, onClose: () => {}, title, children: null }))));
  const names = [...markup.matchAll(/aria-labelledby="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(new Set(names).size, 2);
  assert.deepEqual(names, [...markup.matchAll(/<h2 id="([^"]+)"/g)].map((m) => m[1]));
});
