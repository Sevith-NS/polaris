import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { errorMessage } from './api';
import { scopeLine, streamChat, suggestionsFor } from './assistant';

const realFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = realFetch; });

const answer = (res: Response) => { globalThis.fetch = async () => res; };
const events = (...list: object[]) => new Response(list.map((e) => `data: ${JSON.stringify(e)}\n\n`).join(''));
const ask = async () => {
  let text = '';
  const id = await streamChat({ messages: [{ role: 'user', content: 'Is the debt a worry?' }] }, (t) => { text += t; });
  return { id, text };
};
const fails = (words: string) => assert.rejects(ask(), (err) => errorMessage(err) === words);

test('an answer is complete once the stream says done', async () => {
  answer(events({ type: 'delta', text: 'Debt is ' }, { type: 'delta', text: 'low.' }, { type: 'done', thread_id: 'c2' }));
  assert.deepEqual(await ask(), { id: 'c2', text: 'Debt is low.' });
});

test('a complete answer that could not be saved is still an answer', async () => {
  answer(events({ type: 'delta', text: 'Debt is low.' }, { type: 'done', thread_id: null }));
  assert.deepEqual(await ask(), { id: null, text: 'Debt is low.' });
});

test('a stream that stops before done is a cut-off answer', async () => {
  answer(events({ type: 'delta', text: 'Debt is ' }));
  await fails('The answer was cut off before it finished. Ask again.');
  answer(events());
  await fails('The answer was cut off before it finished. Ask again.');
});

test('a connection lost half way through an answer is a cut-off answer too', async () => {
  let pulls = 0;
  answer(new Response(new ReadableStream({ pull(c) {
    if (pulls++) c.error(new TypeError('network error'));
    else c.enqueue(new TextEncoder().encode('data: {"type":"delta","text":"Debt is "}\n\n'));
  } })));
  await fails('The answer was cut off before it finished. Ask again.');
});

test("a failure shows the server's own words", async () => {
  answer(events({ type: 'delta', text: 'Debt is ' }, { type: 'error', message: 'The answer was too long to finish.' }));
  await fails('The answer was too long to finish.');
  const words = "You've used your 40 chats for today. You'll get more at midnight India time.";
  answer(Response.json({ error: words, code: 'rate_limited' }, { status: 429 }));
  await fails(words);
});

test('suggestions fit the screen, and only ever name the paper portfolio', () => {
  assert.match(suggestionsFor('/s/TCS.NS').join(), /trade plan.*setup/);
  assert.match(suggestionsFor('/home').join(), /paper portfolio/);
  assert.deepEqual(suggestionsFor('/portfolio/risk'), suggestionsFor('/home'));
  assert.doesNotMatch(suggestionsFor('/news').join(), /portfolio|this/);
  for (const path of ['/s/TCS.NS', '/home', '/portfolio', '/news', '/settings']) {
    assert.equal(suggestionsFor(path).length, 3);
    assert.doesNotMatch(suggestionsFor(path).join(), /(?<!paper )portfolio/);
  }
});

test('the header says what the chat can see', () => {
  assert.equal(scopeLine('TCS.NS', false, true), 'Your paper portfolio and TCS.NS');
  assert.equal(scopeLine(undefined, false, true), 'Sees your paper portfolio');
  assert.equal(scopeLine(undefined, true, true), 'Only sees your paper portfolio');
  // The portfolio is left out of the question until it has loaded.
  assert.equal(scopeLine('TCS.NS', false, false), 'TCS.NS, without your paper portfolio');
  assert.equal(scopeLine(undefined, true, false), 'Can’t see your paper portfolio yet');
});
