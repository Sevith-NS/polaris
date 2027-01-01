import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { PLACES } from '@/lib/learn/places';
import { MorePlaces } from './MorePlaces';

const html = renderToStaticMarkup(createElement(MorePlaces));

test('every place is a link that opens beside Polaris and tells it nothing', () => {
  const links = html.match(/<a [^>]*>/g) ?? [];
  assert.equal(links.length, PLACES.flatMap((g) => g.places).length);
  for (const a of links) {
    assert.match(a, /target="_blank"/);
    assert.match(a, /rel="noreferrer"/);
  }
});

test('each group has a heading of its own, and Reddit comes with a warning', () => {
  assert.equal(html.match(/<h3/g)?.length, PLACES.length);
  assert.match(html, /Strangers write on Reddit\. Read them for how people think, not for what to buy\./);
});
