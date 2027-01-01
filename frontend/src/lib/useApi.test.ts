import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cached, isFirst, optimistic, refresh, setApiCacheUser, watch } from './useApi';

/** A fetch whose answers the test releases one at a time, in any order. */
function server() {
  const calls: { url: string; signal?: AbortSignal | null; answer: (body: unknown, status?: number) => void }[] = [];
  globalThis.fetch = ((url: string, init: RequestInit) => new Promise<Response>((resolve, reject) => {
    init.signal?.addEventListener('abort', () => reject(init.signal?.reason));
    calls.push({ url, signal: init.signal, answer: (body, status = 200) => resolve(new Response(JSON.stringify(body), { status })) });
  })) as typeof fetch;
  return calls;
}
const tick = () => new Promise((r) => setTimeout(r, 0));

test('readers of one path share one request', async () => {
  const calls = server();
  const a = refresh('/api/one');
  const b = refresh('/api/one');
  assert.equal(calls.length, 1);
  assert.equal(cached('/api/one')?.loading, true);
  calls[0].answer({ n: 1 });
  await Promise.all([a, b]);
  assert.deepEqual(cached('/api/one')?.data, { n: 1 });
  assert.equal(cached('/api/one')?.loading, false);
});

test('a forced reload wins over an older answer that lands later', async () => {
  const calls = server();
  void refresh('/api/two');
  const fresh = refresh('/api/two', true);
  assert.equal(calls.length, 2);
  calls[1].answer({ v: 'after the write' });
  await fresh;
  calls[0].answer({ v: 'before the write' });
  await tick();
  assert.deepEqual(cached('/api/two')?.data, { v: 'after the write' });
});

test('a failed refresh keeps the last good data and when it arrived, and reports the error', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: 1_000 });
  const calls = server();
  const first = refresh('/api/three');
  calls[0].answer({ ok: true });
  await first;
  t.mock.timers.setTime(9_000);
  const second = refresh('/api/three');
  calls[1].answer({ error: 'down' }, 503);
  await second;
  const entry = cached('/api/three');
  assert.deepEqual(entry?.data, { ok: true });
  assert.equal(entry?.at, 1_000);
  assert.equal((entry?.error as Error).message, 'down');
});

test('a request that never gets an answer ends with a message', async (t) => {
  const limit = new AbortController();
  t.mock.method(AbortSignal, 'timeout', () => limit.signal);
  server();
  const hung = refresh('/api/hung');
  limit.abort(new DOMException('The operation timed out.', 'TimeoutError'));
  await hung;
  assert.equal(cached('/api/hung')?.loading, false);
  assert.match((cached('/api/hung')?.error as Error).message, /took too long/);
});

test('an answer cut off half way is an error, not an empty answer', async () => {
  globalThis.fetch = (async () => new Response('{"rows": [')) as typeof fetch;
  await refresh('/api/cut');
  assert.equal(cached('/api/cut')?.data, undefined);
  assert.ok(cached('/api/cut')?.error);
});

test('an optimistic write shows at once, then the server has the last word', async () => {
  const calls = server();
  const load = refresh('/api/lists');
  calls[0].answer({ symbols: ['AAPL'] });
  await load;

  let finish!: () => void;
  const done = optimistic<{ symbols: string[] }>('/api/lists', (d) => ({ symbols: [...d.symbols, 'TCS.NS'] }),
    () => new Promise<void>((r) => { finish = r; }));
  assert.deepEqual(cached('/api/lists')?.data, { symbols: ['AAPL', 'TCS.NS'] }); // before the server answers
  finish();
  await done;
  assert.equal(calls.length, 2); // reloaded after the write
  calls[1].answer({ symbols: ['AAPL', 'TCS.NS'] });
  await tick();

  const failed = optimistic<{ symbols: string[] }>('/api/lists', () => ({ symbols: [] }),
    () => Promise.reject(new Error('no')));
  assert.deepEqual(cached('/api/lists')?.data, { symbols: [] });
  await assert.rejects(failed, /no/);
  assert.deepEqual(cached('/api/lists')?.data, { symbols: ['AAPL', 'TCS.NS'] }); // undone at once
});

test("another user's answers are dropped", async () => {
  const calls = server();
  setApiCacheUser('user_a');
  const load = refresh('/api/me');
  calls[0].answer({ id: 'user_a' });
  await load;
  setApiCacheUser('user_a');
  assert.ok(cached('/api/me'));
  setApiCacheUser('user_b');
  assert.equal(cached('/api/me'), undefined);
});

/** The parts of a browser tab that decide whether to ask for new data. */
function tab() {
  const doc = Object.assign(new EventTarget(), { visibilityState: 'visible' });
  Object.assign(globalThis, { window: globalThis, document: doc });
  return (state: 'visible' | 'hidden') => {
    doc.visibilityState = state;
    doc.dispatchEvent(new Event('visibilitychange'));
  };
}
const MINUTE = 60_000;

test('a watched path is refreshed at its pace, but not while the tab is hidden', async (t) => {
  t.mock.timers.enable({ apis: ['setInterval', 'Date'], now: Date.parse('2026-12-24T06:00:00Z') });
  const show = tab();
  const calls = server();
  const answered = async (n: number) => {
    assert.equal(calls.length, n);
    calls[n - 1].answer({ n });
    await tick();
  };
  const stop = watch('/api/pulse', { refreshMs: MINUTE });
  await answered(1);
  t.mock.timers.tick(MINUTE);
  await answered(2);

  show('hidden');
  t.mock.timers.tick(5 * MINUTE);
  assert.equal(calls.length, 2);
  show('visible'); // back after 5 minutes: old numbers are replaced at once
  await answered(3);
  show('hidden');
  show('visible'); // a quick look away asks for nothing
  assert.equal(calls.length, 3);

  stop();
  t.mock.timers.tick(10 * MINUTE);
  show('visible');
  assert.equal(calls.length, 3);
});

test('while its markets are closed a path is refreshed every 10 minutes, and at its pace once one opens', async (t) => {
  t.mock.timers.enable({ apis: ['setInterval', 'Date'], now: Date.parse('2026-12-24T03:32:00Z') }); // 09:02 in Mumbai
  tab();
  const calls = server();
  const pass = async (minutes: number) => {
    for (let i = 0; i < minutes; i++) {
      t.mock.timers.tick(MINUTE);
      calls.at(-1)?.answer({});
      await tick();
    }
  };
  const stop = watch('/api/pulse?market=in', { refreshMs: MINUTE, markets: () => ['nse'] });
  calls[0].answer({});
  await tick();
  await pass(9);
  assert.equal(calls.length, 1);
  await pass(1); // 09:12, 10 minutes after the last answer
  assert.equal(calls.length, 2);
  await pass(5); // 09:15 is the open
  assert.equal(calls.length, 5);
  stop();
});

test('a view that opens right after another reuses its answer when it says that is fresh enough', async (t) => {
  t.mock.timers.enable({ apis: ['setInterval', 'Date'], now: Date.parse('2026-12-24T06:00:00Z') });
  tab();
  const calls = server();
  const first = watch('/api/holdings', { freshMs: 30_000 });
  calls[0].answer({ held: 3 });
  await tick();
  const second = watch('/api/holdings', { freshMs: 30_000 });
  assert.equal(calls.length, 1);
  t.mock.timers.tick(31_000);
  const third = watch('/api/holdings', { freshMs: 30_000 });
  assert.equal(calls.length, 2);
  [first, second, third].forEach((stop) => stop());
});

test('a poll after a failure is quiet, so the error stays on screen until something better arrives', async (t) => {
  t.mock.timers.enable({ apis: ['setInterval', 'Date'], now: Date.parse('2026-12-24T06:00:00Z') });
  tab();
  const calls = server();
  const stop = watch('/api/broken', { refreshMs: MINUTE });
  assert.equal(cached('/api/broken')?.loading, true);
  calls[0].answer({ error: 'down' }, 503);
  await tick();
  t.mock.timers.tick(MINUTE);
  assert.equal(calls.length, 2); // asked again
  assert.equal(cached('/api/broken')?.loading, false);
  assert.ok(cached('/api/broken')?.error);
  void refresh('/api/broken', true); // “Try again” does show that it's trying
  assert.equal(cached('/api/broken')?.loading, true);
  calls[2].answer({ up: true });
  await tick();
  assert.deepEqual(cached('/api/broken'), { data: { up: true }, at: Date.now(), error: null, loading: false });
  t.mock.timers.tick(MINUTE);
  assert.equal(cached('/api/broken')?.loading, true); // with numbers on screen, a refresh is no secret
  stop();
});

test('only the first answer is worth waiting for, and a failure is an answer', () => {
  const asked = { data: undefined, error: null, loading: true };
  assert.equal(isFirst(asked), true);
  assert.equal(isFirst({ ...asked, error: new Error('down') }), false);
  assert.equal(isFirst({ ...asked, data: { rows: [] } }), false);
  assert.equal(isFirst({ ...asked, loading: false }), false);
});
