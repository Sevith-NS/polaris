import { formatCrore, formatShare, formatSigned } from '../format';
import type { XY } from './draw';
import { MONEY, VALUE } from './india-flows-data';

/**
 * The sums behind "Who moves India's market". Every month has the money foreign investors put in or took out,
 * how far the market moved that month, and how far it moved the month after.
 */
export type View = 'same' | 'after';
type Month = { name: string; money: number } & Record<View, number>;

const NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/** Percent from one month end to the next. `VALUE` starts a month before `MONEY`. */
const move = (i: number) => (100 * VALUE[i + 1]) / VALUE[i] - 100;

export const MONTHS: Month[] = MONEY.map((money, i) => ({
  name: `${NAMES[(i + 3) % 12]} ${2021 + Math.floor((i + 3) / 12)}`, money, same: move(i), after: move(i + 1),
}));
export const START = MONTHS.findIndex((m) => m.name === 'March 2026');

/** Money and prices went the same way: in and up, or out and down. */
export const inStep = (m: Month, view: View) => (m.money > 0) === (m[view] > 0);
export const tally = (view: View) => MONTHS.filter((m) => inStep(m, view)).length;

export const amount = formatCrore;

const moved = (n: number) => (n > 0 ? 'put in' : 'took out');
export const moneyWords = (m: Month) => `Foreign investors ${moved(m.money)} ${amount(m.money)}.`;
export const marketWords = (m: Month, view: View) =>
  `${view === 'after' ? 'The month after, the' : 'The'} market ${m[view] > 0 ? 'rose' : 'fell'} ${formatShare(Math.abs(m[view]), 1)}.`;
export const says = (i: number, view: View) => `${MONTHS[i].name}. ${moneyWords(MONTHS[i])} ${marketWords(MONTHS[i], view)}`;

/** The star closest to a place in the picture. */
export const nearest = (at: XY, stars: XY[]) => {
  const far = stars.map((s) => Math.hypot(s.x - at.x, s.y - at.y));
  return far.indexOf(Math.min(...far));
};

/**
 * Net buying of shares by financial year, April to March, in ₹ crore. Foreign investors are the totals of Table 181.
 * Mutual funds are from the SEBI Annual Reports 2022-23 (Table 5.7), 2024-25 and 2025-26 (Table 5.5), which revise the monthly Bulletins.
 */
export const YEARS = [
  { name: '2021-22', foreign: -140010, funds: 179902 },
  { name: '2022-23', foreign: -37632, funds: 182055 },
  { name: '2023-24', foreign: 208211, funds: 208162 },
  { name: '2024-25', foreign: -127041, funds: 479167 },
  { name: '2025-26', foreign: -180833, funds: 557961 },
];
type Year = (typeof YEARS)[number];

/** +4.79 or −1.27, in lakh crore, for the end of a bar. */
export const barText = (crore: number, digits: number) => formatSigned(crore / 100_000, digits);

/** The sentence under what mutual funds put in. */
export const yearWords = ({ name, foreign }: Year) =>
  `Indian mutual funds put that much into shares in ${name}. Foreign investors ${moved(foreign)} ${amount(foreign)}${foreign > 0 ? ' too, so others did the selling' : ''}.`;
