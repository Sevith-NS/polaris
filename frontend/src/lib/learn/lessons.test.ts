import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CONTENT } from './content';
import { GROUPS, lessonAfter, lessonOf, LESSONS, nameBox, OPEN, stateOf, TALL, WIDE } from './lessons';

const none = new Set<string>();

test('30 lessons in six groups, and each one once', () => {
  assert.equal(LESSONS.length, 30);
  assert.equal(new Set(LESSONS.map((l) => l.id)).size, 30);
  assert.equal(new Set(LESSONS.map((l) => l.title)).size, 30);
  assert.equal(GROUPS.length, 6);
  assert.ok(LESSONS.every((l) => lessonOf(l.id)?.group === l.group));
});

test('the lessons that can be played are the ones with a page, in teaching order', () => {
  assert.deepEqual([...OPEN].sort(), Object.keys(CONTENT).sort());
  const order = LESSONS.map((l) => l.id);
  assert.deepEqual(OPEN, order.filter((id) => OPEN.includes(id)));
});

test('every lesson sends people to at least four subreddits, each once', () => {
  for (const [id, { threads }] of Object.entries(CONTENT)) {
    assert.ok(new Set(threads.map((t) => t.where)).size >= 4, `${id} has too few`);
    assert.equal(new Set(threads.map((t) => t.url)).size, threads.length, `${id} has a link twice`);
    for (const { url, where } of threads) assert.ok(url.startsWith(`https://www.reddit.com/${where}/`), `${where} opens ${url}`);
  }
});

test('every lesson has three videos, and no video is on two lessons', () => {
  for (const [id, { videos }] of Object.entries(CONTENT)) assert.equal(videos.length, 3, id);
  const all = Object.values(CONTENT).flatMap((c) => c.videos.map((v) => v.id));
  assert.equal(new Set(all).size, all.length);
});

test('one lesson is next, the first open one that isn’t finished', () => {
  const next = (finished: Set<string>) => LESSONS.filter((l) => stateOf(l.id, finished) === 'next').map((l) => l.id);
  assert.deepEqual(next(none), [OPEN[0]]);
  assert.deepEqual(next(new Set([OPEN[0]])), OPEN.slice(1, 2));
  assert.deepEqual(next(new Set(OPEN)), []); // all done, so nothing is next
});

test('a lesson is finished, next, open or still to come', () => {
  const later = LESSONS.find((l) => !OPEN.includes(l.id));
  assert.ok(later);
  assert.equal(stateOf(later.id, none), 'later');
  assert.equal(stateOf(later.id, new Set([later.id])), 'later'); // an old progress note can't open a lesson
  assert.equal(stateOf(OPEN[0], new Set([OPEN[0]])), 'finished');
});

test('after a lesson comes the next one you haven’t finished, and it wraps round', () => {
  const last = OPEN[OPEN.length - 1];
  assert.equal(lessonAfter(OPEN[0], none), OPEN.length > 1 ? OPEN[1] : null);
  assert.equal(lessonAfter(last, none), OPEN.length > 1 ? OPEN[0] : null);
  assert.equal(lessonAfter(last, new Set(OPEN)), null);
});

const touch = (a: Box, b: Box) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
type Box = { left: number; right: number; top: number; bottom: number };
const around = (x: number, y: number, r: number): Box => ({ left: x - r, right: x + r, top: y - r, bottom: y + r });
/** A group's name, measured in the browser at the narrowest map. */
const titleBox = ({ name, at: [x, y] }: (typeof GROUPS)[number]): Box => ({ left: x, right: x + name.length * 8.2, top: y - 11, bottom: y + 11 });

test('every star, name, and group name is inside the sky', () => {
  for (const l of LESSONS) {
    assert.ok(l.x >= 16 && l.x <= WIDE - 16 && l.y >= 20 && l.y <= TALL - 16, l.id);
    const b = nameBox(l);
    assert.ok(b.left >= 0 && b.right <= WIDE + 8 && b.top >= 0 && b.bottom <= TALL + 4, `${l.id} runs out of the sky`);
  }
  for (const g of GROUPS) assert.ok(titleBox(g).left >= 0 && titleBox(g).right <= WIDE, g.name);
});

test('the names of the group you look at never cover a star, a group’s name, or each other', () => {
  for (const g of GROUPS) for (const l of g.lessons) {
    const mine = nameBox(l);
    for (const o of LESSONS) if (o.id !== l.id) assert.ok(!touch(mine, around(o.x, o.y, 15)), `“${l.title}” covers the star of “${o.title}”`);
    for (const o of g.lessons) if (o.id !== l.id) assert.ok(!touch(mine, nameBox(o)), `“${l.title}” and “${o.title}”`);
    for (const o of GROUPS) assert.ok(!touch(mine, titleBox(o)), `“${l.title}” covers “${o.name}”`);
  }
});

test('stars stand clear of each other, so a finger hits the right one', () => {
  LESSONS.forEach((a, i) => LESSONS.slice(i + 1).forEach((b) => assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= 44, `${a.id} and ${b.id}`)));
});

test('a group’s line runs through none of its names', () => {
  for (const g of GROUPS) for (const l of g.lessons) {
    const b = nameBox(l);
    g.lessons.slice(1).forEach((to, i) => {
      const from = g.lessons[i];
      for (let k = 0; k <= 400; k++) {
        const [x, y] = [from.x + ((to.x - from.x) * k) / 400, from.y + ((to.y - from.y) * k) / 400];
        assert.ok(!(x > b.left && x < b.right && y > b.top + 3 && y < b.bottom - 3), `${from.id} to ${to.id} runs through “${l.title}” at ${Math.round(x)}, ${Math.round(y)}`);
      }
    });
  }
});

test('what you do in a lesson fits on two lines and follows the writing rules', () => {
  for (const { title, play } of LESSONS) {
    assert.ok(play.length <= 104, `${title}: ${play.length}`);
    assert.doesNotMatch(play + title, /[—;:!]|\bplease\b|\bsimply\b|\bjust\b/i);
    assert.match(play, /\.$/);
  }
});
