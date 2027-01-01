import assert from 'node:assert/strict';
import { test } from 'node:test';
import { byViews, viewsFrom } from './views';

const now = Date.parse('2026-12-24T12:00:00Z');
const answer = (items: unknown) => ({ items });

test('each video keeps the count YouTube gave it', () => {
  assert.deepEqual(viewsFrom(answer([{ id: 'a', statistics: { viewCount: '1200' } }, { id: 'b', statistics: {} }, { id: 'c', statistics: { viewCount: 'x' } }]), 'Thu, 24 Dec 2026 01:00:00 GMT', now), { a: 1200 });
});

test('a count older than 30 days is dropped, because YouTube’s rules say so', () => {
  assert.equal(viewsFrom(answer([{ id: 'a', statistics: { viewCount: '1200' } }]), 'Mon, 23 Nov 2026 01:00:00 GMT', now), null);
  assert.equal(viewsFrom(answer([{ id: 'a', statistics: { viewCount: '1200' } }]), null, now), null); // no date, so nobody knows how old
});

test('an answer that isn’t one is no answer', () => {
  for (const bad of [null, {}, answer('x'), answer([])]) assert.equal(viewsFrom(bad, 'Thu, 24 Dec 2026 01:00:00 GMT', now), null);
});

test('most watched first, and videos without a count last in our own order', () => {
  const list = ['a', 'b', 'c', 'd'].map((id) => ({ id }));
  assert.deepEqual(byViews(list, { b: 10, d: 30 }).map((v) => v.id), ['d', 'b', 'a', 'c']);
  assert.deepEqual(list.map((v) => v.id), ['a', 'b', 'c', 'd']); // the list itself stays as it was
});
