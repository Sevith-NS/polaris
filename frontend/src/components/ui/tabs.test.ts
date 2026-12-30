import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement as h } from 'react';
import { renderToStaticMarkup as html } from 'react-dom/server';
import { Tabs } from './Tabs';

test('before anything is measured, the chosen tab draws its own underline and the sliding one is hidden', () => {
  const markup = html(h(Tabs<string>, { tabs: [{ id: 'a', label: 'All' }, { id: 'b', label: 'Paused' }], value: 'b', onChange: () => {}, label: 'Alerts', idPrefix: 'x' }));
  const underlined = [...markup.matchAll(/<button [^>]*class="([^"]*)"[^>]*>([^<]+)/g)].filter(([, cls]) => cls.includes('before:bg-fg')).map((m) => m[2]);
  assert.deepEqual(underlined, ['Paused']);
  assert.match(markup, /<span aria-hidden="true" data-line="" class="[^"]*\bhidden\b/);
  assert.doesNotMatch(markup, /data-measured=/);
});
