import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PLACES } from './places';

const all = PLACES.flatMap((g) => g.places);

test('many places to learn, each once', () => {
  assert.ok(all.length >= 25);
  assert.equal(new Set(all.map((p) => p.url)).size, all.length);
  assert.equal(new Set(all.map((p) => p.name)).size, all.length);
  assert.ok(PLACES.every((g) => g.places.length >= 3 && g.places.length <= 6), 'the columns stay about as tall as each other');
});

test('at least 14 of them are subreddits, and each one opens its own front page', () => {
  const reddit = all.filter((p) => p.name.startsWith('r/'));
  assert.ok(reddit.length >= 14);
  for (const { name, url } of reddit) assert.equal(url, `https://www.reddit.com/${name}/`);
  assert.ok(all.every((p) => p.name.startsWith('r/') === p.url.includes('reddit.com')));
});

test('every address is safe, and none is on a site that forbids links', () => {
  for (const { url } of all) {
    assert.equal(new URL(url).protocol, 'https:');
    assert.doesNotMatch(url, /nseindia|niftyindices|bseindia|rbi\.org\.in/); // their terms ask people not to link, or to ask first
  }
});

test('the lines are short and follow the writing rules', () => {
  for (const { name, says } of all) {
    assert.ok(says.length <= 84, `${name}: ${says.length}`);
    assert.match(says, /^[A-Z].*\.$/);
    assert.doesNotMatch(says, /[—;:!]|\bplease\b|\bsimply\b|\bjust\b|\be\.g\.|\bi\.e\./i, name);
  }
});
