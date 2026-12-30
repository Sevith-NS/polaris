import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { goodPass } from '@/lib/owner';

// The browser's cookies and Next's redirect stand outside this test.
const KEY = 's1.AAECAwQFBgcICQoLDA0ODw.NBf7w7hX1W2TUeJV4F8mgfk-vuRLBLnK7NpM2eL0-jo';
type Set = { name: string; value: string; httpOnly?: boolean; sameSite?: string; secure?: boolean; path?: string; maxAge?: number };
let set: Set[] = [];
let deleted: string[] = [];
const stand = (name: string, exports: unknown) => { require.cache[require.resolve(name)] = { loaded: true, exports } as unknown as NodeJS.Module; };
stand('next/headers', { cookies: async () => ({ get: () => undefined, set: (c: Set) => set.push(c), delete: (name: string) => deleted.push(name) }) });
stand('next/navigation', { redirect: (to: string) => { throw new Error(`went to ${to}`); } });
stand('@clerk/nextjs/server', { auth: async () => ({ userId: null }), currentUser: async () => null });
stand('server-only', {});
stand('@/paid/here', { PAID_HERE: true });
const loaded = import('./unlock');

beforeEach(() => { process.env.OWNER_KEY = KEY; set = []; deleted = []; });

const form = (fields: Record<string, string>) => { const f = new FormData(); for (const [k, v] of Object.entries(fields)) f.set(k, v); return f; };
const good = { accessKey: 'polaris-test-key', password: 'correct horse battery' };
const send = async (fields: Record<string, string>) => (await loaded).unlock(null, form(fields));

test('the right key and password give this browser a pass for 30 days, out of reach of scripts', async () => {
  await assert.rejects(send({ ...good, next: '/institutions/order-book' }), /went to \/institutions\/order-book$/);
  const [cookie] = set;
  assert.equal(cookie.name, 'polaris_pass');
  assert.ok(goodPass(KEY, cookie.value));
  assert.deepEqual({ httpOnly: cookie.httpOnly, sameSite: cookie.sameSite, path: cookie.path, maxAge: cookie.maxAge }, { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 30 * 86_400 });
});

test('it only ever goes on to a page of Polaris', async () => {
  for (const next of ['https://evil.test', '//evil.test', '/\\evil.test', '/unlock', '']) await assert.rejects(send({ ...good, next }), /went to \/institutions$/, next);
});

test('a mistake says so without saying which half was wrong, and an empty box is no try', async () => {
  assert.match((await send({ accessKey: '', password: '' }))?.error ?? '', /Enter both/);
  const key = await send({ ...good, accessKey: 'nope' });
  const password = await send({ ...good, password: 'nope' });
  assert.deepEqual(key, password);
  assert.match(key?.error ?? '', /doesn’t match/);
  assert.deepEqual(set, []);
});

test('after 5 wrong tries even the right password has to wait', async () => {
  for (let i = 0; i < 5; i += 1) await send({ ...good, password: `guess ${i}` });
  assert.match((await send(good))?.error ?? '', /15 minutes/);
  assert.deepEqual(set, []);
});

test('without a key on this computer there’s nothing to unlock', async () => {
  delete process.env.OWNER_KEY;
  await assert.rejects(send(good), /went to \/institutions$/);
  assert.deepEqual(set, []);
});

test('locking it again takes the pass away', async () => {
  await assert.rejects((await loaded).lock(), /went to \/institutions$/);
  assert.deepEqual(deleted, ['polaris_pass']);
});
