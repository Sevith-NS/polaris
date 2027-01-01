import assert from 'node:assert/strict';
import { test } from 'node:test';
import { lensPixels } from './lens';

const at = (px: Uint8ClampedArray, w: number, x: number, y: number) => [px[(y * w + x) * 4], px[(y * w + x) * 4 + 1]];

test('the middle of a lens leaves the picture alone', () => {
  const px = lensPixels(120, 60, 20, 16);
  const [x, y] = at(px, 120, 60, 30);
  assert.ok(Math.abs(x - 127.5) <= 1 && Math.abs(y - 127.5) <= 1);
});

test('each edge looks back towards the middle', () => {
  const px = lensPixels(120, 60, 20, 16);
  assert.ok(at(px, 120, 0, 30)[0] > 200, 'left edge looks right');
  assert.ok(at(px, 120, 119, 30)[0] < 55, 'right edge looks left');
  assert.ok(at(px, 120, 60, 0)[1] > 200, 'top edge looks down');
  assert.ok(at(px, 120, 60, 59)[1] < 55, 'bottom edge looks up');
});

test('every pixel is opaque, or the browser would mix the bend with nothing', () => {
  const px = lensPixels(30, 20, 8, 10);
  for (let i = 3; i < px.length; i += 4) assert.equal(px[i], 255);
});
