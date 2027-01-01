import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ApiError } from './api';
import { deleteLater, deletedIds } from './deletes';
import { toastQueue, type Toast } from './toasts';

/** A queue, what's on screen, and every note of a toast going away. */
function setup() {
  let shown: Toast[] = [];
  const gone: string[] = [];
  const queue = toastQueue((all) => { shown = all; });
  const show = (message: string) => queue.show({ message, onGone: () => gone.push(message) });
  return { queue, gone, show, messages: () => shown.map((t) => t.message), find: (m: string) => shown.find((t) => t.message === m)! };
}

test('a toast says once that it went away, whether its time ended, someone closed it, or a newer one took its place', () => {
  const { queue, gone, show, messages, find } = setup();
  ['a', 'b', 'c'].forEach(show);
  const a = find('a');
  queue.close(a);
  queue.close(a); // its time ends just as someone closes it
  assert.deepEqual(gone, ['a']);
  show('d');
  show('e'); // three fit, so the oldest makes room
  assert.deepEqual(messages(), ['c', 'd', 'e']);
  assert.deepEqual(gone, ['a', 'b']);
});

test('leaving the app lets every toast go, so a delete that was waiting is sent', () => {
  const { queue, gone, show, messages } = setup();
  ['a', 'b'].forEach(show);
  queue.closeAll();
  assert.deepEqual([gone, messages()], [['a', 'b'], []]);
});

test('using a toast’s button isn’t the same as letting it go away', () => {
  const { queue, gone, messages, find } = setup();
  let undone = 0;
  queue.show({ message: 'a', action: { label: 'Undo', onClick: () => { undone++; } }, onGone: () => gone.push('a') });
  const a = find('a');
  queue.act(a);
  queue.act(a); // a double press
  assert.deepEqual([undone, gone, messages()], [1, [], []]);
});

test('a toast with a button stays 10 seconds and one without 6', () => {
  const { queue, find } = setup();
  queue.show({ message: 'plain' });
  queue.show({ message: 'undo', action: { label: 'Undo', onClick: () => {} } });
  assert.deepEqual([find('plain').durationMs, find('undo').durationMs], [6_000, 10_000]);
});

test('a deleted row is gone from the screen at once and from the server when Undo is', async () => {
  const { queue, find } = setup();
  const sent: string[] = [];
  const remove = (id: string, send = async () => { sent.push(id); }) => deleteLater(queue, { id, message: `Deleted ${id}`, send });
  remove('one');
  remove('two');
  assert.deepEqual([[...deletedIds()], sent], [['one', 'two'], []]);
  queue.act(find('Deleted one'));
  queue.close(find('Deleted two'));
  await new Promise(setImmediate);
  assert.deepEqual([[...deletedIds()], sent], [['two'], ['two']]); // it stays hidden, or it would show again until the list is read anew
});

test('a delete that fails brings the row back and says why', async () => {
  const { queue, messages, find } = setup();
  deleteLater(queue, { id: 'three', message: 'Deleted three', send: async () => { throw new ApiError('Polaris is unavailable right now.', 503); } });
  queue.close(find('Deleted three'));
  await new Promise(setImmediate);
  assert.ok(!deletedIds().includes('three'));
  assert.deepEqual(messages(), ['Polaris is unavailable right now.']);
});
