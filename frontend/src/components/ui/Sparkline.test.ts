import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement as h } from 'react';
import { renderToStaticMarkup as html } from 'react-dom/server';
import Sparkline, { changeOver } from './Sparkline';

test('how far a line moved is its last point against its first', () => {
  assert.equal(changeOver([100, 140, 98])?.toFixed(6), '-2.000000');
  assert.equal(changeOver([80, 100]), 25);
  assert.equal(changeOver([5, 5]), 0);
});

test('a line with no start, or with one point, has no change to show', () => {
  for (const points of [null, undefined, [], [4], [0, 4]]) assert.equal(changeOver(points), null);
});

test('the size a caller passes is the only one, and without one the line fills its card', () => {
  const size = (className?: string) => html(h(Sparkline, { data: [1, 2], className })).match(/<svg[^>]*class="([^"]*)"/)?.[1];
  assert.equal(size('h-8 w-24'), 'h-8 w-24');
  assert.equal(size(), 'h-10 w-full');
});

test('a line with a label is read out as a picture, and one without stays quiet', () => {
  const said = html(h(Sparkline, { data: [1, 2], label: 'Up over the month' }));
  assert.match(said, /role="img" aria-label="Up over the month"/);
  assert.ok(!said.includes('aria-hidden'));
  assert.match(html(h(Sparkline, { data: [1, 2] })), /aria-hidden="true"/);
});
