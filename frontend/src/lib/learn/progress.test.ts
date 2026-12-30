import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';
import { setStorageUser } from '../browser';
import { finish, keep, readFinished } from './progress';

const store = new Map<string, string>();
const localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => { store.set(k, v); },
  removeItem: (k: string) => { store.delete(k); },
};
const signIn = (user: string | null) => setStorageUser(user);
const finished = () => [...readFinished()];

beforeEach(() => { store.clear(); Object.assign(globalThis, { window: { localStorage } }); signIn(null); });
afterEach(() => { signIn(null); Reflect.deleteProperty(globalThis, 'window'); });

test('a visitor keeps their progress in this browser', () => {
  assert.deepEqual(finished(), []);
  finish('fees');
  finish('borrowing');
  finish('fees'); // twice is once
  assert.deepEqual(finished(), ['fees', 'borrowing']);
});

test('what a visitor finished comes along when they sign in, and is theirs from then on', () => {
  finish('fees');
  signIn('u1');
  assert.deepEqual(finished(), ['fees']);
  keep();
  finish('borrowing');
  assert.deepEqual(finished(), ['fees', 'borrowing']);
  signIn('u2'); // somebody else on the same computer
  assert.deepEqual(finished(), []);
  signIn(null); // and signed out
  assert.deepEqual(finished(), []);
  signIn('u1');
  assert.deepEqual(finished(), ['fees', 'borrowing']);
});

test('nothing breaks when the browser refuses to store, or the note is damaged', () => {
  store.set('polaris:learn', '{"no":');
  assert.deepEqual(finished(), []);
  store.set('polaris:learn', '[1,"fees",null]');
  assert.deepEqual(finished(), ['fees']);
  Object.assign(globalThis, { window: { localStorage: { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); }, removeItem: () => { throw new Error('blocked'); } } } });
  assert.deepEqual(finished(), []);
  finish('fees');
  keep();
  assert.deepEqual(finished(), ['fees']); // for this visit, so the button still does something
  signIn('u1');
  assert.deepEqual(finished(), []);
});
