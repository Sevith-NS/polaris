import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deleteLater } from './deletes';
import { addToWatchlist } from './watchlist';

test('a symbol never goes to a list that is being deleted', async () => {
  const lists = [{ id: 'old', name: 'Old ideas', symbols: [] }, { id: 'core', name: 'Core', symbols: [] }];
  const posted: string[] = [];
  globalThis.fetch = (async (url: string, init: RequestInit) => {
    if (init.method === 'POST') posted.push(url);
    return new Response(JSON.stringify(init.method === 'POST' ? {} : { watchlists: lists }), { status: 200 });
  }) as typeof fetch;
  deleteLater({ show: () => {} }, { id: 'old', message: 'Deleted Old ideas', send: async () => {} });
  assert.equal(await addToWatchlist('INFY.NS'), 'core'); // asked for, since nothing has loaded yet
  assert.equal(await addToWatchlist('TCS.NS'), 'core'); // from what has loaded
  assert.deepEqual(posted, Array(2).fill('/api/backend/api/watchlists/core/items'));
});
