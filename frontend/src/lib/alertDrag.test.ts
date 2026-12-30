import assert from 'node:assert/strict';
import { test } from 'node:test';
import { draggedLevel, lineNear, movedMessage } from './alertDrag';

test('a dragged level keeps the decimals a price of that size needs', () => {
  assert.equal(draggedLevel(1480.2468, 'price_above', 1420.5), '1480.25');
  assert.equal(draggedLevel(1500.001, 'price_above', 1420.5), '1500'); // no zeros to read out
  assert.equal(draggedLevel(0.0000194238, 'price_above', 0.0000181), '0.00001942'); // never 1.9e-5
  assert.equal(draggedLevel(0.043218, 'price_below', 0.05), '0.04322');
});

test('a level stops just short of the latest price, where it would fire at once', () => {
  assert.equal(draggedLevel(1300, 'price_above', 1420.5), '1420.51');
  assert.equal(draggedLevel(1420.5, 'price_above', 1420.5), '1420.51');
  assert.equal(draggedLevel(1600, 'price_below', 1420.5), '1420.49');
  assert.equal(draggedLevel(1420.5, 'price_below', 1420.5), '1420.49');
  assert.equal(draggedLevel(1600, 'price_below', 1), '0.99');
});

test('the stop never rounds back onto or past a latest price with more decimals', () => {
  assert.equal(draggedLevel(1300, 'price_above', 1420.503), '1420.51');
  assert.equal(draggedLevel(1300, 'price_above', 1420.507), '1420.51');
  assert.equal(draggedLevel(1600, 'price_below', 1420.503), '1420.5');
  assert.equal(draggedLevel(1600, 'price_below', 1420.507), '1420.5');
  assert.equal(draggedLevel(1420.504, 'price_above', 1420.503), '1420.51');
  assert.equal(draggedLevel(0.00001, 'price_above', 0.0000181), '0.00001811');
});

test('a level stays above zero, whatever the axis shows', () => {
  assert.equal(draggedLevel(-20, 'price_below', 1420.5), '0.01');
  assert.equal(draggedLevel(0.001, 'price_below', 0.0000181), '0.00001809');
  assert.equal(draggedLevel(0, 'price_below', 0.0000181), '0.00000001');
});

test('the nearest line within reach is grabbed, and the top one of two on the same level', () => {
  const lines = [{ id: 'a', y: 100 }, { id: 'b', y: 108 }, { id: 'c', y: 108 }, { id: 'off', y: null }];
  assert.equal(lineNear(lines, 103)?.id, 'a');
  assert.equal(lineNear(lines, 105)?.id, 'c');
  assert.equal(lineNear(lines, 94)?.id, 'a');
  assert.equal(lineNear(lines, 93), null);
  assert.equal(lineNear([], 100), null);
});

test('the message says the new level, in pounds for a share quoted in pence', () => {
  const alert = { symbol: 'VOD.L', kind: 'price_below' } as const;
  assert.equal(movedMessage(alert, '1200', 'GBp'), 'Alert moved. VOD.L price falls to £12.00.');
  assert.equal(movedMessage(alert, draggedLevel(72.504, 'price_below', 74.1), 'GBp'), 'Alert moved. VOD.L price falls to £0.725.');
  assert.equal(movedMessage({ symbol: 'RELIANCE.NS', kind: 'price_above' }, '1480.25', 'INR'), 'Alert moved. RELIANCE.NS price rises to ₹1,480.25.');
});
