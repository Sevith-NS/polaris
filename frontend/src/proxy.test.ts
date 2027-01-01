import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NextRequest, type NextFetchEvent } from 'next/server';

// Clerk stands outside this test: it only records the addresses it was shown.
const seen: string[] = [];
require.cache[require.resolve('@clerk/nextjs/server')] = {
  loaded: true, exports: { clerkMiddleware: () => (req: NextRequest) => { seen.push(req.url); return new Response('clerk'); } },
} as unknown as NodeJS.Module;
const loaded = import('./proxy');

const visit = async (url: string) => {
  seen.length = 0;
  const proxy = (await loaded).default as (req: NextRequest, event: NextFetchEvent) => Promise<Response> | Response;
  return proxy(new NextRequest(url), {} as NextFetchEvent);
};

test('a broker login never reaches Clerk', async () => {
  const res = await visit('https://polaris.test/settings/brokers/callback/angel?auth_token=live.jwt.token&feed_token=f&state=s1');
  assert.deepEqual(seen, []);
  assert.equal(res.status, 307);
  // Browsers keep the fragment through redirects and never send it to a server.
  assert.equal(res.headers.get('location'), 'https://polaris.test/settings/brokers/callback/angel#auth_token=live.jwt.token&feed_token=f&state=s1');
});

test('Clerk still gets its own parameters back on the callback page', async () => {
  const back = 'https://polaris.test/settings/brokers/callback/angel?__clerk_handshake=abc';
  assert.equal(await (await visit(back)).text(), 'clerk');
  assert.deepEqual(seen, [back]);
  // Both at once: the login moves out first, then Clerk sees the rest.
  const res = await visit('https://polaris.test/settings/brokers/callback?__clerk_handshake=abc&request_token=r');
  assert.equal(res.headers.get('location'), 'https://polaris.test/settings/brokers/callback?__clerk_handshake=abc#request_token=r');
});

test('every other page goes to Clerk untouched', async () => {
  for (const url of ['https://polaris.test/markets?q=TCS', 'https://polaris.test/settings/brokers/callback']) {
    assert.equal(await (await visit(url)).text(), 'clerk');
    assert.deepEqual(seen, [url]);
  }
});
