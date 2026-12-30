import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { firstOf, GROUPS, LESSONS, OPEN, lessonAfter, stateOf } from './learn/lessons';
import { lessonsFor, PAGES, stillOf } from './sneak-peek';

test('everybody can play the two free lessons, and only the owner all of them', () => {
  assert.deepEqual(lessonsFor(true), OPEN);
  assert.deepEqual(lessonsFor(false), ['fees', 'india-flows']);
  assert.ok(lessonsFor(false).every((id) => OPEN.includes(id)));
});

test('on the map a lesson you can’t open is locked, and the next one is always one you can', () => {
  const mine = lessonsFor(false);
  const states = (finished: string[]) => LESSONS.map((l) => [l.id, stateOf(l.id, new Set(finished), mine)] as const);
  const with_ = (state: string, finished: string[] = []) => states(finished).filter(([, s]) => s === state).map(([id]) => id);
  assert.deepEqual(with_('locked').sort(), OPEN.filter((id) => !mine.includes(id)).sort());
  assert.deepEqual(with_('next'), ['fees']);
  assert.deepEqual(with_('next', ['fees']), ['india-flows']);
  assert.deepEqual(with_('next', ['fees', 'india-flows']), []);
  assert.deepEqual(with_('locked', ['borrowing']).includes('borrowing'), true); // finished while it was open
  assert.equal(with_('later').length, LESSONS.length - OPEN.length);
  assert.deepEqual(states([]).filter(([, s]) => s === 'locked').length + mine.length, OPEN.length);
  assert.equal(stateOf('borrowing', new Set()), OPEN[0] === 'borrowing' ? 'next' : 'open'); // for the owner nothing is locked
});

test('selecting a group on the map picks a lesson with a button, if it has one', () => {
  const mine = lessonsFor(false);
  for (const finished of [[], ['fees'], ['fees', 'india-flows']]) {
    for (const group of GROUPS) {
      const state = (id: string) => stateOf(id, new Set(finished), mine);
      const best = ['next', 'open', 'locked', 'finished', 'later'].find((s) => group.lessons.some((l) => state(l.id) === s));
      assert.equal(state(firstOf(group, state)), best, group.name);
    }
  }
});

test('after a free lesson comes the other free one', () => {
  const mine = lessonsFor(false);
  assert.equal(lessonAfter('fees', new Set(['fees']), mine), 'india-flows');
  assert.equal(lessonAfter('india-flows', new Set(['fees', 'india-flows']), mine), null);
});

const ROOT = join(__dirname, '../..');
const locked = [...Object.keys(PAGES), ...OPEN.filter((id) => !lessonsFor(false).includes(id)).map((id) => `lesson-${id}`)];

test('every locked page has a still picture for a laptop and one for a phone, each small enough', () => {
  for (const id of locked) {
    const still = stillOf(id);
    assert.ok(still, `${id} has no picture`);
    assert.ok(still.alt.length > 30, `${id} says too little about its picture`);
    for (const size of ['wide', 'phone'] as const) {
      const file = join(ROOT, 'public', `sneak-peek/${id}-${size}.webp`);
      assert.ok(statSync(file).size < 100_000, `${file} is too large`);
      const [width, height]: [number, number] = still[size];
      const bytes = readFileSync(file);
      assert.deepEqual([bytes.toString('ascii', 0, 4), bytes.toString('ascii', 8, 12)], ['RIFF', 'WEBP']);
      assert.deepEqual(sizeOf(bytes), [width * 2, height * 2], `${file} isn’t twice ${width} by ${height}`);
    }
  }
  assert.equal(readdirSync(join(ROOT, 'public/sneak-peek')).length, locked.length * 2, 'a picture that no page shows');
});

/** The width and height that a WebP file says it has. */
function sizeOf(b: Buffer): [number, number] {
  const kind = b.toString('ascii', 12, 16);
  if (kind === 'VP8X') return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1];
  if (kind === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  const bits = b.readUInt32LE(21);
  return [(bits & 0x3fff) + 1, ((bits >> 14) & 0x3fff) + 1];
}

/** Every page file under Institutions and Your fund. */
const pagesUnder = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? pagesUnder(join(dir, e.name)) : e.name === 'page.tsx' ? [join(dir, e.name)] : []);

test('every page of Institutions and Your fund is behind the gate, a new one too', () => {
  const files = ['institutions', 'fund'].flatMap((part) => pagesUnder(join(ROOT, 'src/app/(app)', part)));
  assert.ok(files.length >= 7);
  for (const file of files) {
    const code = readFileSync(file, 'utf8');
    assert.match(code, /<Gate page="[a-z-]+">/, file);
    if (code.includes('generateMetadata')) assert.match(code, /await unlocked\(\)/, `${file} tells everybody what’s inside in the name of its tab`);
  }
});

test('the words under a page’s picture say whose numbers are in it', () => {
  const from: Record<string, RegExp> = {
    ownership: /US Securities and Exchange Commission for 30 September 2026/,
    'order-book': /Binance, CC BY-NC-SA 4\.0/,
    'fii-dii': /SEBI and the Reserve Bank of India/,
    'short-interest': /Autorité des marchés financiers of 22 December 2026, Licence Ouverte 2\.0, and .*Autoriteit Financiële Markten of 23 December 2026/,
    'global-flows': /US Department of the Treasury/,
    fund: /Yahoo Finance/,
  };
  for (const id of Object.keys(PAGES)) assert.match(stillOf(id)?.caption ?? '', from[id], id);
});

test('the words of the sneak peeks follow the house rules, and none names a price', () => {
  const words = Object.values(PAGES).flatMap((p) => [p.headline, ...p.points.flat()]);
  for (const w of words) {
    assert.doesNotMatch(w, /[—–:;!₹]|please|simply|just /i, w);
    assert.doesNotMatch(w.replace('S&P 500', ''), /\d/, `${w} has a number that will get old`);
  }
  for (const p of Object.values(PAGES)) assert.equal(p.points.length, 3);
  const shown = ['SneakPeek', 'Waitlist', 'JoinWaitlist', 'Joined'].map((f) => readFileSync(join(ROOT, `src/components/sneak-peek/${f}.tsx`), 'utf8')).join('\n');
  assert.doesNotMatch(shown, /[₹$]\s?\d|a month|per month|price/i);
});
