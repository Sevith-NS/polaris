import { beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { NextRequest } from 'next/server';
import { passFor } from '@/lib/owner';

// Clerk stands outside this test: the route only asks it who is signed in.
let session: { userId: string | null; token: string | null };
require.cache[require.resolve('@clerk/nextjs/server')] = {
  loaded: true, exports: { auth: async () => ({ userId: session.userId, getToken: async () => session.token }) },
} as unknown as NodeJS.Module;
const loaded = import('./route');

const ORIGIN = 'https://polaris.test';
type Sent = { url: string; init: RequestInit & { headers: Record<string, string> } };
let sent: Sent[];
let answer: () => Response;

beforeEach(() => {
  session = { userId: 'user_1', token: 'session-token' };
  sent = [];
  answer = () => Response.json({ ok: true });
  globalThis.fetch = (async (url: URL, init: Sent['init']) => {
    sent.push({ url: String(url), init });
    return answer();
  }) as unknown as typeof fetch;
});

async function call(path: string, { method = 'GET', headers = {}, body }: { method?: string; headers?: Record<string, string>; body?: string } = {}) {
  const { GET } = await loaded; // every method shares this handler
  const url = new URL(`/api/backend/${path}`, ORIGIN);
  const from: Record<string, string> = method === 'GET' ? {} : { origin: ORIGIN, 'sec-fetch-site': 'same-origin' };
  const req = new NextRequest(url, { method, headers: { ...from, ...headers }, body });
  return GET(req, { params: Promise.resolve({ path: path.split('?')[0].split('/') }) });
}

test('a request carries the session token and the query, and nothing else of the visitor', async () => {
  const res = await call('api/quotes?symbols=AAPL,TCS.NS', { headers: { cookie: '__session=secret; other=1', 'x-forwarded-for': '10.0.0.1' } });
  assert.equal(res.status, 200);
  assert.equal(sent[0].url, 'http://127.0.0.1:5000/api/quotes?symbols=AAPL,TCS.NS');
  assert.deepEqual(sent[0].init.headers, { authorization: 'Bearer session-token', accept: 'application/json' });
});

test('signed-out and expired sessions are refused before the API is called', async () => {
  session = { userId: null, token: 'left over' };
  assert.equal((await call('api/me')).status, 401);
  session = { userId: 'user_1', token: null };
  assert.equal((await call('api/me')).status, 401);
  assert.equal(sent.length, 0);
});

test('a write from another site is refused', async () => {
  const from = (headers: Record<string, string>) => call('api/me', { method: 'POST', body: '{}', headers });
  assert.equal((await from({ origin: 'https://evil.test', 'sec-fetch-site': 'cross-site' })).status, 403);
  assert.equal((await from({ origin: 'https://evil.test', 'sec-fetch-site': '' })).status, 403);
  // Another app on the same domain counts as another site too.
  assert.equal((await from({ 'sec-fetch-site': 'same-site' })).status, 403);
  assert.equal(sent.length, 0);
  assert.equal((await from({})).status, 200);
});

test('only plain paths under /api are forwarded', async () => {
  for (const path of ['admin', 'api/../admin', 'api/./me', 'api/a b', 'api/a%2Fb']) {
    assert.equal((await call(path)).status, 404, path);
  }
  assert.equal(sent.length, 0);
});

test('a body over 1 MB is refused, whatever size it claims', async () => {
  const big = 'x'.repeat(1024 * 1024 + 1);
  assert.equal((await call('api/me', { method: 'POST', body: big })).status, 413);
  assert.equal((await call('api/me', { method: 'POST', body: '{}', headers: { 'content-length': '9999999' } })).status, 413);
  assert.equal(sent.length, 0);
});

test('the owner’s pass goes to the paid part of the API, and nowhere else', async () => {
  const key = 's1.AAECAwQFBgcICQoLDA0ODw.NBf7w7hX1W2TUeJV4F8mgfk-vuRLBLnK7NpM2eL0-jo';
  const pass = passFor(key);
  const with_ = async (path: string, cookie = pass) => { sent = []; await call(path, { headers: { cookie: `polaris_pass=${cookie}`, 'x-polaris-pass': 'made up' } }); return sent[0].init.headers['x-polaris-pass']; };
  process.env.OWNER_KEY = key;
  assert.equal(await with_('api/institutions/coins'), pass);
  assert.equal(await with_('api/institutions'), pass);
  for (const path of ['api/me', 'api/quotes?symbols=AAPL', 'api/institutionsx']) assert.equal(await with_(path), undefined, path);
  assert.equal(await with_('api/institutions/coins', `${pass}x`), undefined);
  assert.equal(await with_('api/institutions/coins', passFor(key, Date.now() - 31 * 86_400_000)), undefined);
  delete process.env.OWNER_KEY;
  assert.equal(await with_('api/institutions/coins'), undefined);
});

test('broker connections go to the API, and other cookies do not', async () => {
  const id = 'pb_' + 'a'.repeat(32);
  await call('api/brokers', { headers: { cookie: `${id}=sealed; pb_state=st; pb_bad=x; ${id}b=x; __session=secret` } });
  assert.equal(sent[0].init.headers['x-broker-sessions'], `${id}=sealed;pb_state=st`);
});

test('broker cookies come back out of reach of scripts and other sites', async () => {
  const id = 'pb_' + 'b'.repeat(32);
  answer = () => new Response('{}', { headers: { 'x-broker-cookies': JSON.stringify([
    { name: id, value: 'sealed', max_age: 60.9 },
    { name: 'pb_state', value: 'st', max_age: null },
    { name: '__session', value: 'stolen', max_age: 60 },
    { name: id, value: 'x; Domain=evil.test', max_age: 60 },
  ]) } });
  const res = await call('api/brokers');
  assert.deepEqual(res.headers.getSetCookie(), [
    `${id}=sealed; Path=/api/backend; HttpOnly; SameSite=Strict; Max-Age=60`,
    'pb_state=st; Path=/api/backend; HttpOnly; SameSite=Strict',
  ]);
  assert.equal(res.headers.get('x-broker-cookies'), null);

  answer = () => new Response('{}', { headers: { 'x-broker-cookies': JSON.stringify([{ name: id, value: null, max_age: 0 }]) } });
  assert.deepEqual((await call('api/brokers')).headers.getSetCookie(), [
    `${id}=; Path=/api/backend; HttpOnly; SameSite=Strict; Max-Age=0`,
    `${id}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax`,
  ]);
});

test('the API answer passes through with only the headers the browser needs', async () => {
  answer = () => new Response('{"error":"No."}', { status: 429, headers: {
    'content-type': 'application/json', 'retry-after': '30', 'x-request-id': 'r1', server: 'uvicorn', 'set-cookie': 'a=b',
  } });
  const res = await call('api/ai/chat', { method: 'POST', body: '{}' });
  assert.equal(res.status, 429);
  assert.equal(await res.text(), '{"error":"No."}');
  assert.deepEqual(Object.fromEntries(res.headers), { 'content-type': 'application/json', 'retry-after': '30', 'x-request-id': 'r1' });
});

test('an API that cannot be reached is logged, and the visitor gets the reference', async (t) => {
  const log = t.mock.method(console, 'error', () => {});
  answer = () => { throw new TypeError('fetch failed', { cause: Object.assign(new Error('refused'), { code: 'ECONNREFUSED' }) }); };
  const res = await call('api/search?q=my+private+words');
  assert.equal(res.status, 503);
  const body = await res.json();
  assert.equal(body.code, 'unavailable');
  assert.match(body.ref, /^[0-9a-f]{8}$/);
  assert.equal(log.mock.callCount(), 1);
  const line = log.mock.calls[0].arguments.join(' ');
  for (const part of [body.ref, 'GET', '/api/search', 'ECONNREFUSED']) assert.ok(line.includes(part), `${part} in: ${line}`);
  assert.ok(!line.includes('private'), line);
});

test('a visitor who leaves early is not an outage', async (t) => {
  const log = t.mock.method(console, 'error', () => {});
  const { GET } = await loaded;
  const leave = new AbortController();
  answer = () => { leave.abort(); throw leave.signal.reason; };
  await GET(new NextRequest(`${ORIGIN}/api/backend/api/me`, { signal: leave.signal }), { params: Promise.resolve({ path: ['api', 'me'] }) });
  assert.equal(log.mock.callCount(), 0);
});

test('a quick route that gets no answer ends after 45 seconds, and the visitor can try again', async (t) => {
  t.mock.method(console, 'error', () => {});
  const limits: number[] = [];
  const limit = new AbortController();
  t.mock.method(AbortSignal, 'timeout', (ms: number) => { limits.push(ms); return limit.signal; });
  globalThis.fetch = ((_url: URL, init: RequestInit) => new Promise((_, reject) => {
    init.signal!.addEventListener('abort', () => reject(init.signal!.reason));
    limit.abort(new DOMException('The operation timed out.', 'TimeoutError'));
  })) as typeof fetch;
  const res = await call('api/quotes?symbols=AAPL');
  assert.deepEqual(limits, [45_000]);
  assert.equal(res.status, 504);
  const body = await res.json();
  assert.equal(body.code, 'timeout');
  assert.match(body.error, /too long.*try again/i);
});

test('routes that take minutes on purpose have no such limit', async (t) => {
  const limited = t.mock.method(AbortSignal, 'timeout', () => new AbortController().signal);
  for (const path of ['api/ai-chat', 'api/agents/run', 'api/backtest/run', 'api/portfolio-analytics', 'api/holdings-intel']) {
    await call(path, { method: 'POST', body: '{}' });
  }
  await call('api/deep-analysis?symbol=AAPL&ai=1');
  assert.equal(limited.mock.callCount(), 0);
  assert.equal(sent.length, 6);
});
