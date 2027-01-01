import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { missingData, streamDesk } from './agentsDesk';
import { errorMessage } from './api';
import type { DeskEvent } from '../types/agents';

const realFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = realFetch; });

const answer = (res: Response) => { globalThis.fetch = async () => res; };
const events = (...list: object[]) => new Response(list.map((e) => `data: ${JSON.stringify(e)}\n\n`).join(''));
const run = async () => {
  const seen: DeskEvent[] = [];
  await streamDesk({ symbol: 'TCS.NS' }, (e) => seen.push(e));
  return seen.map((e) => e.type);
};

test('a run that finishes hands over every event', async () => {
  answer(events({ type: 'status' }, { type: 'summary' }, { type: 'done' }));
  assert.deepEqual(await run(), ['status', 'summary', 'done']);
});

test('a stream that stops before the end is a failed run, not a finished one', async () => {
  answer(events({ type: 'status' }, { type: 'analyst' }));
  await assert.rejects(run(), (err) => errorMessage(err) === 'The run was cut off before it finished. Run the desk again.');
});

test('an error the desk reports itself is not covered by a second one', async () => {
  answer(events({ type: 'error', message: 'The data could not be read.' }));
  assert.deepEqual(await run(), ['error']);
});

test("a limit shows the server's own words", async () => {
  const words = "You've used your 10 desk runs for today. You'll get more at midnight India time.";
  answer(Response.json({ error: words, code: 'rate_limited' }, { status: 429, headers: { 'Retry-After': '40000' } }));
  await assert.rejects(run(), (err) => errorMessage(err) === words);
});

test('data the desk could not read is named in plain words', () => {
  assert.equal(missingData({ quant: true, news: true }), null);
  assert.equal(missingData({ quant: true, fundamentals: false }), 'The AI had no data for company accounts.');
  assert.equal(missingData({ quant: false, news: false, ml: false }), 'The AI had no data for plan levels, news headlines, and headline tone.');
});
