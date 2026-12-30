import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scatter, sectorsOf, type Star } from '@/lib/sky';
import { countsOf, roomFor } from './Counts';
import { formatPct } from '@/lib/format';
import { layout, roughHeight, textWidth, TO_SECTOR, type Input, type Named } from './layout';
import { TO_NAME } from './seats';

const SECTORS = ['Technology', 'Financial Services', 'Healthcare', 'Energy', 'Consumer Defensive', 'Communication Services', 'Industrials', null];
const NAMES = ['TCS', 'State Bank of India', 'Hindustan Unilever', 'ITC', 'Apple', 'Sun Pharma', 'NTPC', 'Bharat Electronics'];
/** A made-up day: `lean` pulls all of the moves up or down. */
const dayOf = (seed: number, count = 12, lean = 0): Star[] => Array.from({ length: count }, (_, i) => {
  const pick = (of: string) => scatter(`${of}${seed}-${i}`);
  return {
    id: `s${i}`, symbol: `s${i}`, name: NAMES[Math.floor(pick('name') * NAMES.length)], sector: SECTORS[Math.floor(pick('sector') ** 1.6 * SECTORS.length)], industry: null,
    market: i % 2 ? 'us' : 'in', value: 100 / (1 + i), move: Math.round((pick('move') * 5 - 2.5 + lean) * 100) / 100, gain: null,
  };
});
/** The places a sky is drawn in: the landing page and Home on a laptop, a tablet, and a phone. */
const PLACES = { landing: { width: 1344, left: 0, even: true, large: true, phone: false, tall: 380 }, home: { width: 1100, left: 392, even: false, large: false, phone: false, tall: 380 },
  tablet: { width: 704, left: 0, even: false, large: false, phone: false, tall: 490 }, phone: { width: 358, left: 0, even: false, large: false, phone: true, tall: 490 } };
const inputOf = (stars: Star[], place: keyof typeof PLACES): Input => ({ ...PLACES[place], stars, counts: roomFor(countsOf(stars), PLACES[place].large) });
const DAYS = [...Array(14).keys()].map((seed) => dayOf(seed, seed % 5 === 4 ? 30 : 12, [0, 0, 1.5, -2.6][seed % 4]));

/** The two lines of a name. The number is under the name, and both are half as high as the whole. */
const linesOf = (s: Named, large: boolean) => {
  const box = boxOf(s, large ? 40 : 36);
  const middle = (box.top + box.bottom) / 2;
  const number = 15 + textWidth(formatPct(s.move)) + (s.sector ? TO_SECTOR + textWidth(s.sector, 12) : 0);
  return [{ ...box, right: box.left + textWidth(s.name, large ? 16 : 14, 500), bottom: middle }, { ...box, right: box.left + number, top: middle }];
};
const boxOf = (s: Named, high: number) => { const x = s.root + s.lean + s.r + TO_NAME; const middle = s.y + s.shift; return { left: x, right: x + s.room, top: middle - high / 2, bottom: middle + high / 2 }; };

for (const place of Object.keys(PLACES) as (keyof typeof PLACES)[]) {
  test(`names keep clear of each other, of the counts, and stay inside the sky: ${place}`, () => {
    for (const [i, stars] of DAYS.entries()) {
      const input = inputOf(stars, place);
      const sky = layout(input);
      const boxes = sky.stars.map((s) => boxOf(s, input.large ? 40 : 36));
      const [up, down] = input.counts.high;
      const at = input.counts.side === 'left' ? [input.left, input.left + input.counts.wide] : [input.width - input.counts.wide, input.width];
      boxes.forEach((a, n) => {
        assert.ok(a.right <= input.width + 1 && a.left >= input.left, `day ${i}: ${sky.stars[n].name} leaves the sky`);
        assert.ok(a.top >= -sky.horizon && a.bottom <= sky.height - sky.horizon, `day ${i}: ${sky.stars[n].name} leaves the sky above or below`);
        assert.ok(!(a.left < at[1] && a.right > at[0] && a.top < down && a.bottom > -up), `day ${i}: ${sky.stars[n].name} is on the counts`);
        for (const b of boxes.slice(n + 1)) assert.ok(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top, `day ${i}: ${sky.stars[n].name} touches another name`);
      });
    }
  });
}

test('one that moved more is always further from the horizon', () => {
  for (const place of Object.keys(PLACES) as (keyof typeof PLACES)[]) for (const stars of DAYS) {
    const { stars: named } = layout(inputOf(stars, place));
    for (const a of named) for (const b of named) {
      if (a.move * b.move > 0 && Math.abs(a.move) > Math.abs(b.move) + 0.2) assert.ok(Math.abs(a.y) > Math.abs(b.y), `${a.name} ${a.move} and ${b.name} ${b.move}`);
      if (a.move * b.move < 0) assert.ok(Math.sign(a.y) !== Math.sign(b.y), 'up is above and down is below');
    }
  }
});

test('every star says its sector beside its number', () => {
  for (const place of Object.keys(PLACES) as (keyof typeof PLACES)[]) for (const stars of DAYS) {
    for (const s of layout(inputOf(stars, place)).stars) assert.equal(s.sector, sectorsOf(stars).find((g) => g.stars.some((o) => o.id === s.id))!.label);
  }
});

test('a trail runs all the way from the horizon to its star, and only the names in its way hide it', () => {
  let [behind, lost] = [0, 0];
  for (const place of Object.keys(PLACES) as (keyof typeof PLACES)[]) for (const [i, stars] of DAYS.entries()) {
    const input = inputOf(stars, place);
    const { stars: named } = layout(input);
    for (const s of named) {
      const way = Math.abs(s.y);
      const others = named.filter((o) => o !== s && Math.sign(o.y) === Math.sign(s.y)).flatMap((o) => linesOf(o, input.large));
      s.gaps.forEach(([from, to], n) => assert.ok(to > from && (n === 0 || from > s.gaps[n - 1][1] + 9), `day ${i}: the gaps of ${s.name} are out of order`));
      assert.ok(s.gaps.every(([, to]) => to < way - 10), `day ${i}: ${s.name} has no trail right behind it`);
      if (s.gaps.length) behind += 1;
      for (let away = 1; away < way; away += 2) {
        const [x, y] = [s.root + s.lean * (away / way) ** 2, Math.sign(s.y) * away];
        const hidden = s.gaps.some(([from, to]) => away >= from && away <= to);
        const near = (air: number) => others.some((b) => x > b.left - air && x < b.right + air && y > b.top - air && y < b.bottom + air);
        if (near(0)) assert.ok(hidden, `day ${i}, ${place}: the trail of ${s.name} runs through a name`);
        if (hidden && !near(14)) lost += 2;
      }
    }
    if (named.length < 3) assert.ok(named.every((s) => s.gaps.length === 0));
  }
  assert.ok(behind > 5, 'none of these days has a trail with a name in its way');
  assert.ok(lost < 200, `${lost} pixels of these trails are hidden although nothing is in their way`);
});

test('the 12 largest have a name, and so do the one that rose most and the one that fell most, however small they are', () => {
  const many = dayOf(3, 34).map((s, i) => (i === 30 ? { ...s, move: 19.98 } : i === 22 ? { ...s, move: -9 } : s));
  for (const place of Object.keys(PLACES) as (keyof typeof PLACES)[]) {
    const { stars: named, small } = layout(inputOf(many, place));
    assert.deepEqual(named.map((s) => s.id).sort(), [...many.slice(0, 12).map((s) => s.id), 's30', 's22'].sort(), place);
    assert.equal(small.length, 34 - 14);
    assert.ok(!small.some((s) => s.id === 's30' || s.id === 's22'));
  }
  assert.equal(layout(inputOf(DAYS[0], 'landing')).stars.length, 12); // nobody comes twice
});

test('a new price keeps the others where they are', () => {
  const stars = DAYS[0];
  const input = inputOf(stars, 'landing');
  const before = layout(input);
  const after = layout({ ...input, stars: stars.map((s, i) => (i === 5 ? { ...s, move: s.move! + 0.02 } : s)) }, before);
  const moved = after.stars.filter((s) => Math.abs(s.root - before.stars.find((o) => o.id === s.id)!.root) > 1);
  assert.ok(moved.length <= 2, `${moved.length} stars went somewhere else`);
});

test('the height that is reserved is close to the height it gets', () => {
  for (const place of ['landing', 'home'] as const) for (const stars of DAYS) {
    const input = inputOf(stars, place);
    assert.ok(Math.abs(roughHeight(input) - layout(input).height) < 90, `${place}: ${roughHeight(input)} and ${layout(input).height}`);
  }
});
