import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readChatText } from './chatText';

/** One word per line kind, with bold parts in <>. */
const read = (text: string) => readChatText(text).map((l) =>
  `${l.kind === 'text' ? '' : `${l.kind}: `}${l.parts.map((p) => (p.bold ? `<${p.text}>` : p.text)).join('')}`);

test('bold, bullets and plain lines', () => {
  assert.deepEqual(read('Worth **₹10,42,310** now.\n- Apple is **largest**\n* Infosys\n• TCS\n\nEnd'),
    ['Worth <₹10,42,310> now.', 'bullet: Apple is <largest>', 'bullet: Infosys', 'bullet: TCS', '', 'End']);
});

test('a heading loses its hash marks, and a hash that is part of the text stays', () => {
  assert.deepEqual(read('## Debt\n### **Cash** flow ##\n#1 by value'), ['heading: Debt', 'heading: <Cash> flow', '#1 by value']);
});

test('a table row becomes its cells, and the dashes row goes', () => {
  assert.deepEqual(read('| | FY24 | FY25 |\n|:---|---:|---|\n| Revenue | **9.0** | |\nYear | Debt\n--- | ---'),
    ['– · FY24 · FY25', 'Revenue · <9.0> · –', 'Year | Debt']);
});

test('a link shows as its text only', () => {
  assert.deepEqual(read('See [the filing](https://x.y/a_(b)) and **[Mint](https://z.w "News")**. ![Chart](https://x.y/c.png)'),
    ['See the filing and <Mint>. Chart']);
  assert.deepEqual(read('An array[0] (see note) stays'), ['An array[0] (see note) stays']);
});

test('text that is still arriving never shows half a mark', () => {
  assert.deepEqual(read('Worth **₹10,4'), ['Worth <₹10,4>']);
  assert.deepEqual(read('Worth **₹10,42,310*'), ['Worth <₹10,42,310>']);
  assert.deepEqual(read('Worth **'), ['Worth ']);
  assert.deepEqual(read('##'), ['heading: ']);
  assert.deepEqual(read('See [the filing](https://x.'), ['See the filing']);
  assert.deepEqual(read('| Year | Debt |\n|--'), ['Year · Debt']);
  assert.deepEqual(read('| Year | Debt |\n|---|---|\n| 2025 | 0.'), ['Year · Debt', '2025 · 0.']);
  assert.deepEqual(read('| Year | Debt |\n|'), ['Year · Debt']);
});

test('two stars inside a sum are not bold', () => {
  assert.deepEqual(read('2**3 is 8'), ['2**3 is 8']);
});

test('markup from the model stays text', () => {
  assert.deepEqual(read('<img src=x onerror=alert(1)>'), ['<img src=x onerror=alert(1)>']);
});
