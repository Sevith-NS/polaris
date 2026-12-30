import assert from 'node:assert/strict';
import { test } from 'node:test';
import { amount, barText, inStep, marketWords, moneyWords, MONTHS, nearest, says, START, tally, YEARS, yearWords, type View } from './india-flows';
import { MONEY, VALUE } from './india-flows-data';

const VIEWS: View[] = ['same', 'after'];
const at = (name: string) => MONTHS.findIndex((m) => m.name === name);
const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);

test('63 months, April 2021 to June 2026, each with the month after it', () => {
  assert.deepEqual([MONEY.length, VALUE.length, MONTHS.length], [63, 65, 63]);
  assert.deepEqual([MONTHS[0].name, MONTHS[9].name, MONTHS[42].name, MONTHS[62].name], ['April 2021', 'January 2022', 'October 2024', 'June 2026']);
  assert.equal(MONTHS[START].name, 'March 2026');
  for (let i = 0; i < 62; i++) assert.equal(MONTHS[i].after, MONTHS[i + 1].same);
});

test('the months add up to the totals the Reserve Bank prints, give or take its rounding', () => {
  const printed = [-140010, -37632, 208211, -127041, -180833, -143150];
  printed.forEach((total, y) => assert.ok(Math.abs(sum(MONEY.slice(y * 12, y * 12 + 12)) - total) <= 2, `year ${y}`));
  assert.deepEqual(YEARS.map((y) => y.foreign), printed.slice(0, 5));
});

test('how much the market moved is one month end against the last', () => {
  // 44,471,430 over 47,435,137 is 0.93752, and 41,241,172 over 46,350,671 is 0.88976.
  assert.ok(Math.abs(MONTHS[at('October 2024')].same - -6.248) < 0.001);
  assert.ok(Math.abs(MONTHS[at('March 2026')].same - -11.024) < 0.001);
  // 48,596,815 over 47,409,896 is 1.02504, July 2026 against June.
  assert.ok(Math.abs(MONTHS[62].after - 2.504) < 0.001);
});

test('money and prices went the same way in 41 of 63 months, and in 29 a month later', () => {
  assert.deepEqual([tally('same'), tally('after')], [41, 29]);
  assert.equal(inStep(MONTHS[at('October 2024')], 'same'), true); // money out, market down
  assert.equal(inStep(MONTHS[at('October 2024')], 'after'), false); // then up 0.4%
  assert.equal(inStep(MONTHS[at('April 2026')], 'same'), false); // money out, market up
});

test('the counts in the notes are what the months say', () => {
  const came = MONTHS.filter((m) => m.money > 0);
  const left = MONTHS.filter((m) => m.money < 0);
  const rose = (list: typeof MONTHS, view: View) => list.filter((m) => m[view] > 0).length;
  assert.deepEqual([came.length, left.length], [27, 36]);
  assert.deepEqual([rose(came, 'same'), rose(left, 'same')], [24, 19]);
  assert.deepEqual([rose(came, 'after'), rose(left, 'after')], [18, 25]); // 67% and 69%, about 2 in 3 either way
  // The month before, the market had already risen in 23 of 27 when money came in, and in 19 of 35, about half, when it left. The first month has none before it.
  const known = MONTHS.slice(1).map((m, i) => ({ money: m.money, before: MONTHS[i].same }));
  const risen = (list: typeof known) => [list.filter((m) => m.before > 0).length, list.length];
  assert.deepEqual(risen(known.filter((m) => m.money > 0)), [23, 27]);
  assert.deepEqual(risen(known.filter((m) => m.money < 0)), [19, 35]);
});

test('amounts are written the Indian way', () => {
  assert.equal(amount(-94017), '₹94,017 crore');
  assert.equal(amount(-8), '₹8 crore');
  assert.equal(amount(99999), '₹99,999 crore');
  assert.equal(amount(-117775), '₹1.18 lakh crore');
  assert.equal(amount(208211), '₹2.08 lakh crore');
});

test('the numbers on the bars are in lakh crore, with their direction', () => {
  assert.deepEqual(YEARS.map((y) => barText(y.funds, 2)), ['+1.80', '+1.82', '+2.08', '+4.79', '+5.58']);
  assert.deepEqual(YEARS.map((y) => barText(y.foreign, 2)), ['−1.40', '−0.38', '+2.08', '−1.27', '−1.81']);
  assert.equal(barText(-127041, 1), '−1.3');
});

test('a month in words, now and a month later', () => {
  assert.equal(says(at('October 2024'), 'same'), 'October 2024. Foreign investors took out ₹94,017 crore. The market fell 6.2%.');
  assert.equal(says(at('October 2024'), 'after'), 'October 2024. Foreign investors took out ₹94,017 crore. The month after, the market rose 0.4%.');
  assert.equal(says(START, 'same'), 'March 2026. Foreign investors took out ₹1.18 lakh crore. The market fell 11.0%.');
  assert.equal(says(START, 'after'), 'March 2026. Foreign investors took out ₹1.18 lakh crore. The month after, the market rose 12.3%.');
  assert.equal(says(at('December 2023'), 'same'), 'December 2023. Foreign investors put in ₹66,135 crore. The market rose 8.5%.');
  assert.equal(says(at('October 2022'), 'same'), 'October 2022. Foreign investors took out ₹8 crore. The market rose 3.0%.');
  // Both ends of the line of months.
  assert.equal(says(0, 'same'), 'April 2021. Foreign investors took out ₹9,659 crore. The market rose 1.3%.');
  assert.equal(says(62, 'after'), 'June 2026. Foreign investors took out ₹49,340 crore. The month after, the market rose 2.5%.');
});

test('the words never contradict the numbers, in any month or view', () => {
  MONTHS.forEach((m, i) => VIEWS.forEach((view) => {
    const money = moneyWords(m);
    const market = marketWords(m, view);
    assert.equal(/put in/.test(money), m.money > 0, says(i, view));
    assert.equal(/took out/.test(money), m.money < 0, says(i, view));
    assert.equal(/rose/.test(market), m[view] > 0, says(i, view));
    assert.equal(/fell/.test(market), m[view] < 0, says(i, view));
    assert.doesNotMatch(market, / 0\.0%/); // a move this small would need its own words
    assert.equal(inStep(m, view), /put in/.test(money) === /rose/.test(market), says(i, view));
    assert.doesNotMatch(says(i, view), /[—:;!−-]/);
  }));
});

test('the months with a name are the ones worth finding', () => {
  assert.equal(Math.max(...MONEY), MONTHS[at('December 2023')].money); // the most they put in
  assert.equal(Math.min(...MONEY), MONTHS[at('March 2026')].money); // the most they took out
  assert.equal(Math.max(...MONTHS.map((m) => m.same)), MONTHS[at('April 2026')].same); // the best month, while they sold
});

test('pressing the sky picks the nearest star', () => {
  const stars = [{ x: 10, y: 10 }, { x: 50, y: 10 }, { x: 50, y: 60 }];
  assert.equal(nearest({ x: 12, y: 8 }, stars), 0);
  assert.equal(nearest({ x: 48, y: 40 }, stars), 2);
  assert.equal(nearest({ x: 900, y: -40 }, stars), 1);
});

test('a year in words says who bought and who sold', () => {
  assert.deepEqual(YEARS.map((y) => y.name), ['2021-22', '2022-23', '2023-24', '2024-25', '2025-26']);
  assert.deepEqual(YEARS.map((y) => amount(y.funds)), ['₹1.80 lakh crore', '₹1.82 lakh crore', '₹2.08 lakh crore', '₹4.79 lakh crore', '₹5.58 lakh crore']);
  assert.match(yearWords(YEARS[3]), /in 2024-25.*took out ₹1\.27 lakh crore/);
  assert.match(yearWords(YEARS[1]), /took out ₹37,632 crore/);
  for (const y of YEARS) assert.equal(/took out/.test(yearWords(y)), y.foreign < 0, y.name);
  for (const y of YEARS) assert.equal(/ too, so others did the selling\.$/.test(yearWords(y)), y.foreign > 0, y.name);
  assert.match(yearWords(YEARS[2]), /put in ₹2\.08 lakh crore/); // the year both bought
});
