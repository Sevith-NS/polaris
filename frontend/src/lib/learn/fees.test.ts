import assert from 'node:assert/strict';
import { test } from 'node:test';
import { afterFees, FEES, MOST_GROWTH, MOST_YEARS, picture, SAID, scaleFor, specks, STUDY, sumWords, twoFunds, words, worth, type Fee } from './fees';

const [high, low, index] = FEES;
const cents = (n: number) => Math.round(n * 100) / 100;
/** Every place the three controls of the big picture can stop. */
const STOPS = FEES.flatMap((fee) => Array.from({ length: (MOST_GROWTH + 1) * MOST_YEARS }, (_, i) => ({ fee, growth: Math.floor(i / MOST_YEARS), years: (i % MOST_YEARS) + 1 })));
const at = (s: { fee: Fee; growth: number; years: number }) => `${s.fee.label}, ${s.growth}%, ${s.years} years`;
const dollarsIn = (text: string) => [...text.matchAll(/\$([\d,]+(\.\d+)?)/g)].map((m) => Number(m[1].replaceAll(',', '')));

test('the yearly fee comes off first, then the cut of the gain that is left', () => {
  assert.equal(cents(afterFees(8, high)), 4.8); // (8 − 2) × 80%
  assert.equal(cents(afterFees(8, low)), 5.95); // (8 − 1) × 85%
  assert.equal(cents(afterFees(8, index)), 7.88); // no cut
  assert.equal(cents(afterFees(15, high)), 10.4);
});

test('nobody takes a cut when there is no gain left', () => {
  assert.equal(afterFees(2, high), 0);
  assert.equal(afterFees(1, high), -1);
  assert.equal(afterFees(0, high), -2);
  assert.equal(afterFees(0, low), -1);
  assert.equal(afterFees(-20, high), -22);
});

test('$100 at 8% for 20 years, worked out a year at a time', () => {
  let mine = 100;
  let without = 100;
  for (let year = 0; year < 20; year++) {
    const yearly = mine * 0.02;
    const left = mine * 0.08 - yearly;
    mine += left - left * 0.2;
    without *= 1.08;
  }
  assert.deepEqual([cents(worth(8, 20)), cents(worth(afterFees(8, high), 20))], [466.1, 255.4]);
  assert.deepEqual([cents(without), cents(mine)], [466.1, 255.4]);
});

test('the words at the start and at both ends of every control', () => {
  assert.deepEqual(words(8, high, 20), {
    label: '$255 after 20 years', other: 'It would be $466 without fees.', big: 'Fees cost you 58%', rest: 'of what you’d have made',
  });
  assert.deepEqual(words(8, high, 1), {
    label: '$104.80 after 1 year', other: 'It would be $108 without fees.', big: 'Fees cost you 40%', rest: 'of what you’d have made', // $3.20 of $8
  });
  assert.deepEqual(words(15, high, 30), {
    label: '$1,946 after 30 years', other: 'It would be $6,621 without fees.', big: 'Fees cost you 72%', rest: 'of what you’d have made',
  });
  assert.deepEqual(words(0, high, 20), {
    label: '$66.76 after 20 years', other: 'It would be $100 without fees.', big: 'Fees cost you $33.24', rest: 'in a fund that made nothing',
  });
  assert.deepEqual(words(8, index, 20), {
    label: '$456 after 20 years', other: 'It would be $466 without fees.', big: 'Fees cost you 3%', rest: 'of what you’d have made',
  });
});

test('fees that take the whole gain, and then some of your own money', () => {
  assert.deepEqual([words(2, high, 20).big, words(2, high, 20).rest, words(2, high, 20).label],
    ['Fees cost you 100%', 'of what you’d have made', '$100 after 20 years']);
  assert.deepEqual([words(1, high, 20).big, words(1, high, 20).rest, words(1, high, 20).label],
    ['Fees cost you 100%', 'of what you’d have made, and $18.21 of your own', '$81.79 after 20 years']);
});

test('what the page says never contradicts itself, at any stop', () => {
  for (const s of STOPS) {
    const w = words(s.growth, s.fee, s.years);
    const [mine] = dollarsIn(w.label);
    const [without] = dollarsIn(w.other);
    assert.ok(mine < without, at(s));
    if (s.growth === 0) {
      assert.equal(cents(100 - mine), dollarsIn(w.big)[0], at(s));
      continue;
    }
    const share = Number(/(\d+)%/.exec(w.big)?.[1]);
    assert.ok(share >= 1 && share <= 100, at(s));
    if (mine <= 100) {
      assert.equal(share, 100, at(s));
      assert.equal(cents(100 - mine), dollarsIn(w.rest)[0] ?? 0, at(s));
    } else {
      // The dollars on screen are rounded, so a reader's own sum may land just next to it, never a point away.
      const sum = (100 * (without - mine)) / (without - 100);
      assert.ok(share < 100 && Math.abs(sum - share) < 1, `${at(s)}: says ${share}%, the dollars say ${sum.toFixed(2)}%`);
      assert.ok(!w.rest.includes('$'), at(s));
    }
  }
});

test('more years, more growth, or a smaller fee never leave you with less', () => {
  for (const s of STOPS) {
    const mine = worth(afterFees(s.growth, s.fee), s.years);
    assert.ok(worth(afterFees(s.growth + 1, s.fee), s.years) > mine, at(s));
    if (s.fee === high) assert.ok(worth(afterFees(s.growth, low), s.years) > mine, at(s));
    if (s.fee === low) assert.ok(worth(afterFees(s.growth, index), s.years) > mine, at(s));
  }
});

test('the sum in the notes, and what it says when nothing is left', () => {
  assert.deepEqual([sumWords(8, high).first, sumWords(8, high).second], ['(8% − 2%) × 80%', '= 4.8% a year']);
  assert.deepEqual([sumWords(15, low).first, sumWords(15, low).second], ['(15% − 1%) × 85%', '= 11.9% a year']);
  assert.deepEqual([sumWords(8, index).first, sumWords(8, index).second], ['8% − 0.12%', '= 7.88% a year']);
  assert.deepEqual([sumWords(2, high).first, sumWords(2, high).second], ['2% − 2%', '= 0% a year']);
  assert.deepEqual([sumWords(0, high).first, sumWords(0, high).second], ['0% − 2%', '= −2% a year']);
  // The words explain the 80% in the sum, whatever the cut is.
  assert.match(sumWords(8, high).why, /^The 2% .* You keep 80% of the gain that’s left\. /);
  assert.match(sumWords(8, low).why, /^The 1% .* You keep 85% of the gain that’s left\. /);
  assert.match(sumWords(2, high).why, /whole gain/);
  assert.match(sumWords(1, high).why, /shrinks/);
  assert.match(sumWords(0, index).why, /set list.* Nobody takes a cut of the gain, but the 0\.12% still/);
});

test('the sum in the notes works out at every stop', () => {
  for (const s of STOPS) {
    const { first, second } = sumWords(s.growth, s.fee);
    const [, made, yearly, keep = 100] = /^\(?(\d+)% − ([\d.]+)%\)?(?: × (\d+)%)?$/.exec(first) ?? [];
    const [answer] = second.replace('−', '-').match(/-?[\d.]+/) ?? [];
    assert.equal(cents(((Number(made) - Number(yearly)) * Number(keep)) / 100), Number(answer), `${first} ${second}`);
  }
});

test('the dollar scale always fits 30 years without fees', () => {
  assert.deepEqual(scaleFor(0), { top: 300, ticks: [0, 100, 200, 300] });
  assert.deepEqual(scaleFor(8).ticks, [0, 100, 250, 500, 750, 1000]);
  assert.deepEqual(scaleFor(15).ticks, [0, 2000, 4000, 6000]); // $100 would sit on top of $0
  for (let growth = 0; growth <= MOST_GROWTH; growth++) {
    const { top, ticks } = scaleFor(growth);
    assert.ok(worth(growth, MOST_YEARS) <= top && ticks.length >= 3 && ticks.length <= 6, `${growth}%`);
    ticks.slice(1).forEach((t, i) => assert.ok((t - ticks[i]) / top >= 0.07 && t <= top, `${growth}%: ${ticks}`));
  }
});

type Box = { l: number; t: number; r: number; b: number };
const apart = (p: Box, q: Box, by: number) => p.r + by <= q.l || q.r + by <= p.l || p.b + by <= q.t || q.b + by <= p.t;
/** Room a light text needs. Measured in Helvetica Neue, no statement takes more than 0.471 of its size per letter. */
const wide = (text: string, size: number) => text.length * size * 0.475;

const WIDTHS = [288, 328, 398, 560, 699, 700, 720, 872, 1112];

test('a drag puts your star on the year under the pointer, and past the end it stays on the last one', () => {
  for (const width of WIDTHS) {
    const p = picture(width, 8, high, 20);
    for (let year = 0; year <= MOST_YEARS; year++) assert.ok(Math.abs(p.yearAt(p.x(year)) - year) < 0.01, `${width}px, year ${year}`);
    assert.equal(p.yearAt(width), MOST_YEARS);
  }
});

test('words, star, and lines keep clear of each other at every stop and width', () => {
  for (const width of WIDTHS) {
    assert.ok(picture(width, 8, high, 20).note.shown, `${width}px: the start has a name when the page opens`);
    for (const s of STOPS) {
      const p = picture(width, s.growth, s.fee, s.years);
      const w = words(s.growth, s.fee, s.years);
      const where = `${width}px, ${at(s)}`;
      const [bigSize, restSize] = p.small ? [32, 16] : [40, 20];
      const lines = Math.ceil(wide(w.rest, restSize) / width);
      const big = { l: 0, t: 0, r: wide(w.big, bigSize), b: bigSize + 4 };
      const rest = { l: 0, t: big.b, r: Math.min(width, wide(w.rest, restSize)), b: big.b + lines * (restSize + 8) };
      const key = { l: 0, t: rest.b, r: 180, b: rest.b + 20 };
      const said = { l: p.said.left, t: p.said.top, r: p.said.left + SAID.width, b: p.said.top + SAID.height };
      // The star is a cross: a tall thin ray and a wide thin one.
      const tall = { l: p.star.x - 4, t: p.star.y - 27, r: p.star.x + 4, b: p.star.y + 27 };
      const flat = { l: p.star.x - 19, t: p.star.y - 7, r: p.star.x + 19, b: p.star.y + 7 };
      const note = { l: 0, t: p.note.top, r: 100, b: p.note.top + 16 };

      assert.ok(said.l >= 0 && said.r <= width && said.t >= 0, `${where}: the words leave the picture`);
      for (const line of [big, rest, key]) assert.ok(apart(line, said, 6), `${where}: the words touch the statement`);
      assert.ok(apart(said, tall, 6) && apart(said, flat, 6), `${where}: the star touches the words`);
      if (p.note.shown) {
        for (const other of [said, tall, flat, key]) assert.ok(apart(note, other, 8), `${where}: the start's name touches something`);
        assert.ok(p.star.x > note.r, `${where}: a line runs through the start's name`);
      }
      // Without fees is the highest line, so clearing it clears them all.
      for (let x = Math.max(0, said.l); x <= Math.min(p.right, said.r); x += 4) assert.ok(p.y(worth(s.growth, p.yearAt(x))) >= said.b + 6, `${where}: a line runs through the words`);
      for (let x = 0; x <= note.r; x += 4) assert.ok(!p.note.shown || p.y(worth(s.growth, p.yearAt(x))) >= note.b + 4, `${where}: a line runs through the start's name`);
      assert.ok(p.star.y >= p.ring.y && p.ring.y >= p.y(scaleFor(s.growth).top) - 0.1 && p.star.y < p.base, `${where}: the star leaves the picture`);
      assert.ok(p.star.y + 27 <= p.foot - 4, `${where}: the star sits on the slider`);
    }
  }
});

test('dust is spread evenly, stays where it is told, and never moves', () => {
  const places = (paths: string[]) => paths.join('').split('M').slice(1).map((p) => p.split('h')[0].split(' ').map(Number));
  const all = places(specks(400, 100, () => true));
  const inside = (x: number, y: number) => x > 200 && y < 50; // a quarter of the picture
  const some = places(specks(400, 100, inside));
  assert.equal(specks(400, 100, inside).length, 3);
  assert.ok(all.length > 500 && all.length < 1500, `${all.length} specks`);
  assert.ok(all.every(([x, y]) => x >= 0 && x <= 400 && y >= 0 && y <= 100) && some.every(([x, y]) => inside(x, y)));
  assert.ok(Math.abs(some.length / all.length - 0.25) < 0.05, `${some.length} of ${all.length}`);
  assert.deepEqual(specks(400, 100, inside), specks(400, 100, inside));
});

test('two funds: the gain and the loss cancel out, the fees add up', () => {
  const t = twoFunds(20);
  assert.deepEqual([t.up, t.down, t.paid].map(cents), [114.4, 78, 7.6]); // $2 + 20% of $18, and $2
  assert.equal(t.result, 'You made $0 and paid $7.60');
  assert.match(t.detail, /\$200 is now \$192\.40\.$/);
  assert.deepEqual([t.winner.title, t.winner.takes, t.winner.why], ['Gains 20%', 'It takes $5.60 and leaves you $114.40.', '$2, plus 20% of the $18 that’s left.']);
  assert.deepEqual([t.loser.title, t.loser.takes], ['Loses 20%', 'It takes $2 and leaves you $78.']);
});

test('two funds: no cut until the gain is more than the yearly fee', () => {
  assert.deepEqual([0, 1, 2, 3, 40].map((n) => cents(twoFunds(n).paid)), [4, 4, 4, 4.2, 11.6]);
  assert.equal(twoFunds(0).winner.title, 'Ends flat');
  assert.equal(twoFunds(0).winner.title, twoFunds(0).loser.title);
  assert.equal(twoFunds(0).result, 'You made $0 and paid $4');
  assert.doesNotMatch(twoFunds(2).winner.why, /20%/);
  assert.equal(twoFunds(0).detail, 'Neither fund made anything. The fees still add up, because each one takes its 2%, win or lose. Your $200 is now $196.');
  assert.equal(twoFunds(2).detail, 'The gain and the loss cancel out. The fees don’t, because each fund takes its 2%, win or lose. Your $200 is now $196.');
  assert.equal(twoFunds(3).detail, 'The gain and the loss cancel out. The fees don’t, because the fund that lost gives nothing back. Your $200 is now $195.80.');
});

test('two funds: the amounts on screen add up at every stop', () => {
  for (let n = 0; n <= 40; n++) {
    const t = twoFunds(n);
    const [took, left] = dollarsIn(t.winner.takes);
    const [tookToo, leftToo] = dollarsIn(t.loser.takes);
    const [, paid] = dollarsIn(t.result);
    const [start, now] = dollarsIn(t.detail);
    assert.deepEqual([cents(took + left), cents(tookToo + leftToo), cents(took + tookToo), cents(left + leftToo), cents(start - paid)], [100 + n, 100 - n, paid, now, now], `${n}%`);
  }
});

test('the study: its shares come from its own totals', () => {
  // Ben-David, Birru, and Rossi, 30 December 2021, Table 2, "Cumulative": millions of dollars above a safe rate.
  assert.equal(STUDY.gained - STUDY.yearly, 228_167);
  assert.equal(STUDY.gained - STUDY.yearly - STUDY.cuts, 114_889); // what investors kept
  assert.deepEqual([STUDY.took, STUDY.managers, STUDY.investors], [50, 64, 36]);
});
