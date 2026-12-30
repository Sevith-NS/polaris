/*
 * The lessons of Learn and their places on the map. Each group is a small
 * constellation, joined in the order we'd take its lessons. The map shows the
 * names of one group at a time, so 30 lessons still leave the sky clear.
 */
export type Lesson = {
  /** The last part of its address. */
  id: string;
  title: string;
  /** What you do in it. */
  play: string;
  /** Where its star sits in a sky of WIDE by TALL. */
  x: number;
  y: number;
  /** Its name goes on the left of the star, where there's no room on the right. */
  left?: boolean;
  /** Moves its name up or down, so no line touches it. */
  nudge?: number;
};
export type Group = { name: string; at: [number, number]; lessons: Lesson[] };

export const WIDE = 1112;
export const TALL = 500;

export const GROUPS: Group[] = [
  {
    name: 'Start here', at: [24, 14], lessons: [
      { id: 'share', title: 'What a share is', x: 29, y: 53, play: 'Cut a company into more and more slices, and see who gets richer.' },
      { id: 'price', title: 'How a price is made', x: 117, y: 104, play: 'Match the buyers with the sellers, then send in one big order.' },
      { id: 'cash', title: 'What rising prices do to cash', x: 61, y: 146, play: 'Hide money under a mattress in any year you like, then go shopping today.' },
      { id: 'way-back', title: 'Why a 50% fall needs a 100% rise', x: 27, y: 187, nudge: -7, play: 'Drag a star down to choose a loss, then find the rise that brings you back.' },
      { id: 'scams', title: 'Spot the scam', x: 151, y: 229, play: 'Read eight messages and find the words that give each one away.' },
    ],
  },
  {
    name: 'Owning things', at: [404, 14], lessons: [
      { id: 'spread', title: 'Why own more than one thing', x: 410, y: 48, play: 'Add companies one by one, then switch on a crash that hits them all.' },
      { id: 'bonds', title: 'What a bond is', x: 516, y: 107, left: true, play: 'Hold an old bond while you move the interest rate.' },
      { id: 'indexes', title: 'What an index measures', x: 596, y: 131, play: 'Make an index rise while most of its companies fall.' },
      { id: 'fees', title: 'What 2 and 20 really costs', x: 513, y: 167, nudge: 4, play: 'Turn up a fund’s fees and see what’s left for you after 20 years.' },
      { id: 'monthly', title: 'All at once, or a little each month', x: 420, y: 195, left: true, play: 'Put in the same money both ways, and count which one wins more often.' },
      { id: 'rupee-dollar', title: 'What the rupee does to US shares', x: 466, y: 236, play: 'Pick two dates and split what you made into the share and the dollar.' },
    ],
  },
  {
    name: 'Reading the evidence', at: [790, 14], lessons: [
      { id: 'profit-cash', title: 'Profit is not cash', x: 808, y: 64, nudge: -7, play: 'Run a shop that sells on credit, and try to pay the staff.' },
      { id: 'fund-filings', title: 'Reading a fund’s filing', x: 1004, y: 105, left: true, nudge: 7, play: 'Open a real filing and find out what it leaves out.' },
      { id: 'insiders', title: 'When insiders trade', x: 1060, y: 174, left: true, nudge: -10, play: 'Sort the trades by a company’s own bosses that say something from the ones that don’t.' },
      { id: 'luck-or-skill', title: 'Luck or skill', x: 871, y: 205, left: true, play: 'Let 1,000 managers flip coins for 10 years, then hire the best one.' },
    ],
  },
  {
    name: 'Taking risk', at: [24, 290], lessons: [
      { id: 'both-sides', title: 'Bets on a rise and on a fall', x: 30, y: 474, play: 'Balance bets on a rise with bets on a fall, then let the market drop.' },
      { id: 'borrowing', title: 'How borrowing breaks a fund', x: 70, y: 436, play: 'Drag a star to choose how much you borrow. Then live through March 2020.' },
      { id: 'three-times', title: 'Why “3 times the market” is not', x: 122, y: 400, play: 'Shake the market and bring it back to where it began, then look at your fund.' },
      { id: 'options', title: 'What an option is', x: 200, y: 368, nudge: 7, play: 'Pay a small fee today for a choice later, then drag the price on the last day.' },
      { id: 'many-managers', title: 'Inside a firm with many managers', x: 318, y: 332, left: true, nudge: -10, play: 'Run ten managers at once and decide who gets more money.' },
    ],
  },
  {
    name: 'When it goes wrong', at: [404, 290], lessons: [
      { id: 'rough-times', title: 'Funds that sell when it gets rough', x: 420, y: 326, play: 'Set a limit on how bumpy a fund may get and watch it sell.' },
      { id: 'safe-trades', title: 'When a safe trade goes wrong', x: 452, y: 366, play: 'Hold two bonds that should cost the same, and wait for them to agree.' },
      { id: 'cheap-currency', title: 'Borrowing in a cheap currency', x: 500, y: 404, play: 'Borrow yen, buy dollars, and see what one bad week can undo.' },
      { id: 'bank-run', title: 'How a safe bank runs out of cash', x: 566, y: 440, nudge: -7, play: 'Hold safe bonds, let interest rates rise, then face a queue of customers.' },
      { id: 'gamestop', title: 'The GameStop story, corrected', x: 650, y: 474, left: true, nudge: 7, play: 'Replay January 2021 and check who really did the buying.' },
    ],
  },
  {
    name: 'How markets move', at: [790, 290], lessons: [
      { id: 'india-flows', title: 'Who moves India’s market', x: 806, y: 474, play: 'Match five years of Indian markets to the foreign money behind each month.' },
      { id: 'big-orders', title: 'How big orders hide', x: 886, y: 430, play: 'Sell a million shares without moving the price against yourself.' },
      { id: 'index-funds', title: 'Why index funds must buy', x: 842, y: 392, nudge: 8, play: 'Add a company to an index and see who has to buy it that day.' },
      { id: 'new-listing', title: 'A new listing’s first week', x: 960, y: 352, left: true, nudge: -8, play: 'Guess how much of their new shares people sell in the first week, then check.' },
      { id: 'expiry-day', title: 'Expiry day in India', x: 1060, y: 326, left: true, nudge: -8, play: 'Watch the last hour of a day when thousands of bets end at once.' },
    ],
  },
];

export const LESSONS = GROUPS.flatMap((g) => g.lessons.map((l) => ({ ...l, group: g.name })));
export const lessonOf = (id: string) => LESSONS.find((l) => l.id === id);

/** The room a lesson's name takes in the sky, at the narrowest the map gets, where words take up the most of it. */
export function nameBox({ title, x, y, left, nudge = 0 }: Lesson) {
  const wide = title.length * 8.4 + 12;
  return { left: left ? x - 20 - wide : x + 20, right: left ? x - 20 : x + 20 + wide, top: y + nudge - 11, bottom: y + nudge + 11 };
}

/** The lessons that can be played, in teaching order. Their words are in ./content. */
export const OPEN = [
  'share', 'price', 'cash', 'way-back', 'scams', 'spread', 'bonds', 'indexes',
  'fees', 'monthly', 'rupee-dollar', 'profit-cash', 'fund-filings', 'insiders', 'luck-or-skill', 'both-sides',
  'borrowing', 'three-times', 'options', 'safe-trades', 'cheap-currency', 'bank-run', 'gamestop', 'india-flows',
  'big-orders', 'index-funds', 'new-listing',
];

export type State = 'finished' | 'next' | 'open' | 'locked' | 'later';

/** `mine` are the lessons this person can play. The others are locked (lib/sneak-peek.ts). */
export function stateOf(id: string, finished: ReadonlySet<string>, mine: string[] = OPEN): State {
  if (!OPEN.includes(id)) return 'later';
  if (!mine.includes(id)) return 'locked';
  if (finished.has(id)) return 'finished';
  return id === mine.find((other) => !finished.has(other)) ? 'next' : 'open';
}

/** The lesson a group opens with: the one you'd take next there, or else the best one that has a button. */
export const firstOf = (group: Group, state: (id: string) => State): string =>
  (['next', 'open', 'locked', 'finished', 'later'] as const).flatMap((s) => group.lessons.filter((l) => state(l.id) === s))[0].id;

/** The lesson to offer after this one: the next that isn't finished, going round. Null when all the others are. */
export function lessonAfter(id: string, finished: ReadonlySet<string>, mine: string[] = OPEN): string | null {
  const at = mine.indexOf(id);
  return [...mine.slice(at + 1), ...mine.slice(0, at)].find((other) => !finished.has(other)) ?? null;
}
