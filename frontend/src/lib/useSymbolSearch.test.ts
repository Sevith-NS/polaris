import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup as html } from 'react-dom/server';
import { useSymbolSearch } from './useSymbolSearch';

const first = (query: string) => html(h(() => useSymbolSearch(query).status));

test('a search that has not been sent yet is on its way, not without matches', () => {
  assert.equal(first('rel'), 'loading');
  assert.equal(first('  '), 'idle');
});
