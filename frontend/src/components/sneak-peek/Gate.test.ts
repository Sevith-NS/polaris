import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { OPEN } from '@/lib/learn/lessons';
import { passFor } from '@/lib/owner';
import type { Standing } from '@/lib/sneak-peek';

// Clerk and the browser's cookies stand outside this test. `down` is an outage of Clerk's API, and `silent` is one that never answers.
const KEY = 's1.AAECAwQFBgcICQoLDA0ODw.NBf7w7hX1W2TUeJV4F8mgfk-vuRLBLnK7NpM2eL0-jo';
const outside: { userId: string | null; cookie?: string; notes: Record<string, unknown>; down: boolean; silent: boolean; asked: number; written: [string, unknown][] } = { userId: 'user_1', notes: {}, down: false, silent: false, asked: 0, written: [] };
const answer = <T,>(value: T) => { if (outside.down) throw new Error('Clerk is down'); return value; };
const stand = (name: string, exports: unknown) => { require.cache[require.resolve(name)] = { loaded: true, exports } as unknown as NodeJS.Module; };
stand('@clerk/nextjs/server', {
  auth: async () => ({ userId: outside.userId }),
  currentUser: async () => { outside.asked += 1; if (outside.silent) await new Promise(() => {}); return answer({ privateMetadata: outside.notes }); },
  clerkClient: async () => ({ users: { updateUserMetadata: async (id: string, change: unknown) => { answer(null); outside.written.push([id, change]); } } }),
});
stand('next/headers', { cookies: async () => ({ get: (name: string) => (name === 'polaris_pass' && outside.cookie ? { value: outside.cookie } : undefined) }) });
stand('server-only', {});
const here = { PAID_HERE: true };
stand('@/paid/here', here);
const loaded = Promise.all([import('./Gate'), import('./join'), import('./SneakPeek'), import('./Waitlist')]);

beforeEach(() => {
  process.env.OWNER_KEY = KEY;
  here.PAID_HERE = true;
  Object.assign(outside, { userId: 'user_1', cookie: undefined, notes: {}, down: false, silent: false, asked: 0, written: [] });
});

/** What somebody gets instead of the page, or 'opened'. */
async function shown(inside: string | null = 'the page itself') {
  const [{ Gate }, , { SneakPeek }] = await loaded;
  const got = await Gate({ page: 'fii-dii', children: inside });
  if (inside !== null && got === inside) return 'opened';
  const { type, props } = got as ReactElement<{ page: string; standing: string }>;
  assert.equal(type, SneakPeek);
  assert.equal(props.page, 'fii-dii');
  assert.ok(!JSON.stringify(props).includes('the page itself'), 'the page went along with its sneak peek');
  return props.standing;
}

test('the owner’s pass opens the page, and Clerk isn’t asked anything', async () => {
  outside.cookie = passFor(KEY);
  assert.equal(await shown(), 'opened');
  assert.equal(outside.asked, 0);
});

test('a pass that’s old, changed, or made with another key opens nothing', async () => {
  const other = KEY.replace('NBf7', 'NBf8');
  const month = 86_400_000 * 31;
  for (const cookie of [passFor(KEY, Date.now() - month), `${passFor(KEY)}x`, passFor(other), 'yes', '']) {
    outside.cookie = cookie;
    assert.equal(await shown(), 'join', cookie);
  }
});

test('without a key on the server nobody gets in, whatever the browser sends', async () => {
  outside.cookie = passFor(KEY);
  delete process.env.OWNER_KEY;
  assert.equal(await shown(), 'join');
});

test('in a copy without the paid part even the owner sees the sneak peek', async () => {
  outside.cookie = passFor(KEY);
  assert.equal(await shown(null), 'join');
  here.PAID_HERE = false;
  assert.equal(await shown(), 'join');
});

test('everybody else gets the sneak peek, and it knows if you joined before', async () => {
  assert.equal(await shown(), 'join');
  outside.notes = { waitlist: '2026-12-27T08:00:00.000Z' };
  assert.equal(await shown(), 'joined');
  outside.down = true; // then the button is there again, and pressing it says what's wrong
  assert.equal(await shown(), 'join');
  outside.userId = null;
  assert.equal(await shown(), 'signed-out');
});

test('a Clerk that never answers doesn’t hold the page up', async () => {
  outside.silent = true;
  const asked = Date.now();
  assert.equal(await shown(), 'join');
  assert.ok(Date.now() - asked < 3000);
});

test('the panel promises only what there is, and asks nobody twice', async () => {
  const [, , , { Waitlist }] = await loaded;
  const says = (standing: Standing) => renderToStaticMarkup(createElement(Waitlist, { standing, next: '/fund' })).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  const more = OPEN.filter((id) => !['fees', 'india-flows'].includes(id)).length;
  for (const standing of ['signed-out', 'join', 'joined'] as const) assert.ok(says(standing).includes(`All of Institutions All of Your fund ${more} more lessons in Learn`), standing);
  assert.match(says('join'), /None of this is open yet\. .*Join the waitlist/);
  assert.doesNotMatch(says('joined'), /None of this|Join the waitlist/);
});

test('joining writes a note on your own record, which only the owner can read', async () => {
  const [, { joinWaitlist }] = await loaded;
  assert.deepEqual(await joinWaitlist(), { joined: true });
  const [[id, change]] = outside.written;
  assert.equal(id, 'user_1');
  const { privateMetadata, ...rest } = change as { privateMetadata: { waitlist: string } };
  assert.deepEqual(Object.keys(privateMetadata), ['waitlist']);
  assert.ok(Math.abs(Date.parse(privateMetadata.waitlist) - Date.now()) < 5000);
  assert.deepEqual(rest, {});
});

test('joining again keeps the first date, because it says who was first', async () => {
  const [, { joinWaitlist }] = await loaded;
  outside.notes = { waitlist: '2026-12-01T08:00:00.000Z' };
  assert.deepEqual(await joinWaitlist(), { joined: true });
  assert.deepEqual(outside.written, []);
});

test('joining says what went wrong', async () => {
  const [, { joinWaitlist }] = await loaded;
  outside.down = true;
  assert.match((await joinWaitlist())?.error ?? '', /didn’t reach us/);
  outside.userId = null;
  assert.match((await joinWaitlist())?.error ?? '', /session has ended/);
  assert.deepEqual(outside.written, []);
});
