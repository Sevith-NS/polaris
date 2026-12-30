import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DUST, linePath, tenth } from './draw';

test('a path joins its points, to a tenth of a pixel', () => {
  assert.equal(linePath([{ x: 0, y: 10 }, { x: 5.25, y: 7.04 }]), 'M0.0 10.0L5.3 7.0');
});

test('places are rounded the same on the server and in the browser', () => {
  assert.equal(tenth(1 / 3), 0.3);
  assert.equal(tenth(2.25), 2.3);
});

// If these move, every picture in Learn gets another sky.
const PINNED = [[74, 7.4], [56.4, 36.4]];

test('the faint stars are the same every time and stay inside the picture', () => {
  assert.equal(DUST.length, 420);
  assert.ok(DUST.every((d) => d.x >= 0 && d.x < 1 && d.y >= 0 && d.y < 1 && [0, 1, 2].includes(d.size)));
  assert.deepEqual(DUST.slice(0, 2).map((d) => [tenth(d.x * 100), tenth(d.y * 100)]), PINNED);
  assert.ok(new Set(DUST.map((d) => d.x)).size > 400); // spread out, not in rows
});
