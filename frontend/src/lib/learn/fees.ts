import { formatMoney, formatQuantity } from '../format';
import { tenth } from './draw';

/**
 * The sums behind "What 2 and 20 really costs". You put in $100 and the fund
 * makes the same percent every year. Each year it takes its yearly fee from all
 * of your money first, then its cut of the gain that's left.
 */
export const PUT_IN = 100;
export const MOST_YEARS = 30;
export const MOST_GROWTH = 15;

/** The first two are the top and the bottom of what the SEC calls typical. The last is what the average dollar in US index ETFs paid in 2024. */
export const FEES = [
  { id: 'high', label: '2 and 20', yearly: 2, cut: 20 },
  { id: 'low', label: '1 and 15', yearly: 1, cut: 15 },
  { id: 'index', label: '0.12% index fund', yearly: 0.12, cut: 0 },
] as const;
export type Fee = (typeof FEES)[number];

/** What your money makes in a year after fees, in percent. There's no cut of a loss. */
export const afterFees = (growth: number, fee: Fee) => {
  const left = growth - fee.yearly;
  return left > 0 ? left * (1 - fee.cut / 100) : left;
};

/** What your $100 is worth after some years at a yearly percent. */
export const worth = (percent: number, years: number) => PUT_IN * (1 + percent / 100) ** years;

/** Cents, unless the amount is whole or `whole` leaves them out. */
const money = (value: number, whole = false) => formatMoney(value, 'USD', whole || Math.round(value * 100) % 100 === 0 ? 0 : 2);
const percent = (n: number) => `${n < 0 ? '−' : ''}${formatQuantity(Math.abs(n).toFixed(2))}%`;

/** What the picture says. Cents stay until $250, so the percent always fits the dollars next to it. */
export function words(growth: number, fee: Fee, years: number) {
  const without = worth(growth, years);
  const mine = worth(afterFees(growth, fee), years);
  const whole = without >= 250;
  const own = mine < PUT_IN ? money(PUT_IN - mine) : '';
  const share = Math.min(100, Math.round((100 * (without - mine)) / (without - PUT_IN)));
  return {
    label: `${money(mine, whole)} after ${years} ${years === 1 ? 'year' : 'years'}`,
    other: `It would be ${money(without, whole)} without fees.`,
    big: `Fees cost you ${growth ? `${share}%` : own}`,
    rest: growth ? `of what you’d have made${own && `, and ${own} of your own`}` : 'in a fund that made nothing',
  };
}

/** The sum of one year, on two lines, and why it goes that way. */
export function sumWords(growth: number, fee: Fee) {
  const left = growth - fee.yearly;
  const cut = fee.cut > 0 && left > 0;
  const off = `${percent(growth)} − ${percent(fee.yearly)}`;
  const share = `The ${percent(fee.yearly)} is a share of all your money`;
  let why = `${share}, and it comes off first. You keep ${100 - fee.cut}% of the gain that’s left. You also lose what those fees would have earned.`;
  if (!fee.cut) why = `An index fund buys everything on a set list, such as 500 big US companies. Nobody takes a cut of the gain, but the ${percent(fee.yearly)} still comes off every year.`;
  else if (left === 0) why = `${share}, and it comes off first. Here it takes the whole gain, so nothing is left for a cut, or for you.`;
  else if (left < 0) why = `${share}, so it comes off even when the fund makes less than that. There’s no gain left to take a cut of, and your money shrinks.`;
  return { first: cut ? `(${off}) × ${100 - fee.cut}%` : off, second: `= ${percent(afterFees(growth, fee))} a year`, why };
}

/** The dollar scale. It fits 30 years without fees, and never ends below $300, so slow growth still looks slow. */
export function scaleFor(growth: number) {
  const top = Math.max(300, worth(growth, MOST_YEARS));
  const step = [100, 250, 500, 1000, 2000].find((s) => top / s < 4.6) ?? top;
  const ticks = Array.from({ length: Math.floor(top / step) + 1 }, (_, i) => i * step);
  // What you put in gets its own mark, unless it would sit on top of $0.
  if (!ticks.includes(PUT_IN) && PUT_IN / top >= 0.07) ticks.splice(1, 0, PUT_IN);
  return { top, ticks };
}

/** The room the words beside your star take up. The widest is 208. */
export const SAID = { width: 210, height: 48 };

/** Where everything in the big picture goes, in pixels. It's here so a test can try every stop at every width. */
export function picture(width: number, growth: number, fee: Fee, years: number) {
  const small = width < 700;
  const right = width - 62; // the dollars are written past it, clear of the star
  const base = small ? 388 : 356;
  const deep = small ? 232 : 300;
  const { top, ticks } = scaleFor(growth);
  const x = (year: number) => tenth((year / MOST_YEARS) * right);
  const y = (dollars: number) => tenth(base - (dollars / top) * deep);
  const yearAt = (px: number) => Math.min(MOST_YEARS, (px / right) * MOST_YEARS);
  const ring = { x: x(years), y: y(worth(growth, years)) };
  const star = { x: ring.x, y: y(worth(afterFees(growth, fee), years)) };

  // The words hang on the left of the line through your star, over the line without fees, which is highest under
  // their right end. Near the start there's no room on the left, so they float above the star.
  const beside = ring.x - 10 >= SAID.width;
  const end = beside ? ring.x - 10 : SAID.width;
  const bottom = Math.min(ring.y - (beside ? 6 : 14), star.y - (beside ? 14 : 36), y(worth(growth, yearAt(end))) - 10);
  const said = { left: tenth(end - SAID.width), top: tenth(bottom - SAID.height), bottom: tenth(bottom), beside };

  // The start has a name while there's room for it.
  const nameTop = tenth(y(worth(growth, yearAt(100))) - 24);
  const note = { top: nameTop, shown: star.x >= 130 && (said.left >= 112 || nameTop >= said.bottom + 12) };
  return { small, right, base, foot: base + 32, ticks, x, y, yearAt, ring, star, said, note };
}

/** A number from 0 to 1 that's always the same for the same `i`. */
const roll = (i: number, salt: number) => { const v = Math.sin((i + 1) * 12.9898 + salt * 78.233) * 43758.5453; return v - Math.floor(v); };

/** Fine dust over a picture, always in the same places, kept where `inside` says. One svg path for each of three sizes. */
export function specks(width: number, height: number, inside: (x: number, y: number) => boolean) {
  const paths = ['', '', ''];
  for (let i = 0; i < (width * height) / 45; i++) {
    const x = tenth(roll(i, 1) * width);
    const y = tenth(roll(i, 2) * height);
    if (inside(x, y)) paths[i % 3] += `M${x} ${y}h.01`;
  }
  return paths;
}

/** Two funds with 2 and 20 and $100 in each. In a year one gains `percentEach`, and the other loses as much. */
export function twoFunds(percentEach: number) {
  const { yearly } = FEES[0];
  const end = (change: number) => worth(afterFees(change, FEES[0]), 1);
  const up = end(percentEach);
  const down = end(-percentEach);
  const took = { up: PUT_IN + percentEach - up, down: PUT_IN - percentEach - down };
  const paid = took.up + took.down;
  const cut = percentEach > yearly;
  const takes = (fee: number, left: number) => `It takes ${money(fee)} and leaves you ${money(left)}.`;
  // About as long at every stop, so the slider under these words doesn't jump.
  const reason = cut ? 'The gain and the loss cancel out. The fees don’t, because the fund that lost gives nothing back.'
    : percentEach ? `The gain and the loss cancel out. The fees don’t, because each fund takes its ${yearly}%, win or lose.`
    : `Neither fund made anything. The fees still add up, because each one takes its ${yearly}%, win or lose.`;
  const still = `It still takes its ${yearly}%.`;
  return {
    up, down, paid,
    result: `You made $0 and paid ${money(paid)}`,
    detail: `${reason} Your $200 is now ${money(2 * PUT_IN - paid)}.`,
    winner: {
      title: percentEach ? `Gains ${percentEach}%` : 'Ends flat', takes: takes(took.up, up),
      why: cut ? `${money(yearly)}, plus 20% of the ${money(percentEach - yearly)} that’s left.` : percentEach ? `Its ${yearly}% comes first and uses up the gain.` : still,
    },
    loser: { title: percentEach ? `Loses ${percentEach}%` : 'Ends flat', takes: takes(took.down, down), why: percentEach ? 'It gives nothing back for the loss.' : still },
  };
}

/**
 * Ben-David, Birru, and Rossi, "The Performance of Hedge Fund Performance Fees", 30 December 2021, Table 2: what
 * 5,917 funds made above a safe interest rate from 1995 to 2016, and what managers took of it, in millions of dollars.
 */
const TOTALS = { gained: 316_847, yearly: 88_680, cuts: 113_278 };
const managers = Math.round((100 * (TOTALS.yearly + TOTALS.cuts)) / TOTALS.gained);
export const STUDY = {
  ...TOTALS,
  /** Their cut, as a percent of the gain that was left after the yearly fee. */
  took: Math.round((100 * TOTALS.cuts) / (TOTALS.gained - TOTALS.yearly)),
  /** Cents of every dollar, yearly fee included. */
  managers, investors: 100 - managers,
};
