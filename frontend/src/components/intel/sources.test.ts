import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement as h } from 'react';
import { renderToStaticMarkup as html } from 'react-dom/server';
import type { NarrativeSources } from '@/types/intel';
import { Sources } from './Sources';

const headline = (title: string): NarrativeSources['news'][number] => ({ title, outlet: 'Mint', published: null, link: 'https://example.com/a' });
const words = (sources: NarrativeSources) => html(h(Sources, { sources })).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

test('a text says how much it was written from', () => {
  assert.match(words({ profile: null, news: [headline('One')] }), /^Written from 1 headline /);
  assert.match(words({ profile: 'Yahoo Finance', news: [headline('One'), headline('Two')] }), /^Written from the Yahoo Finance company profile and 2 headlines /);
  assert.equal(words({ profile: null, news: [] }), '');
});
