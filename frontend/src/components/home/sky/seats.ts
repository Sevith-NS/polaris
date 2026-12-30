/*
 * Finds a place for every star with a name. How far a star is from the horizon
 * says how much it moved, so the search goes left and right first. Only where a
 * height is full does a star go a little further out, and never past one that
 * moved more. Everything is counted from the horizon, in pixels, the same way in
 * both halves.
 */

/** A piece of the picture that something fills. `near` is the side of the horizon. */
export type Box = { left: number; right: number; near: number; far: number };
export type Unseated = {
  id: string; up: boolean;
  /** How far from the horizon it belongs. */
  due: number;
  r: number;
  /** How wide and how high its name is, with the number under it. */
  words: number; high: number;
  /** Its sector. */
  team: number;
  /** Where its trail would like to leave the horizon, and what a pixel away from that costs. */
  wish: number; pull: number;
};
/** A star in its place, and the box around its name. */
export type Seat = Unseated & Box & {
  /** How far from the horizon it is. */
  away: number;
  x: number;
  /** Where its trail leaves the horizon. */
  root: number;
  /** How much further out its name is than the star. Only right at the horizon, which a name never touches. */
  lift: number;
  body: Box;
};
export type Rules = {
  /** What isn't free, in the upper half and in the lower one. */
  walls: [up: Box, down: Box];
  left: number; right: number;
  /** What it costs a star to leave its wish at all. */
  leave: number;
};

export const TO_NAME = 9; // from a star to its name
const FLOOR = 5; // how far from the horizon a name has to stay
const MOST = 600; // how much further out than it belongs a star may go
const TAIL = 26; // the part of a trail that always has to be free
const AROUND = 5; // how far around a name a trail is hidden
const SHORT = 10; // a shorter piece of a trail between two names isn't worth showing
const NEVER = 1e6; // what it costs when two things lie on each other
const PASSED = 1e5; // and when a star is further out than one that moved more
const FURTHER = 0.9; // what a pixel further out costs
const OUT = 6; // the search goes this far outwards at once
const ASIDE = 8; // and this far sideways

/** A trail leans to the right on its way out, like the path of a star that rises or sets. */
const leanOf = (away: number) => Math.min(0.16 * away, 44);

/** Whether a trail runs through a box. `from` is where the part of it that counts begins. */
export function crosses({ root, x, away }: Seat, { left, right, near, far }: Box, air: number, from = 0): boolean {
  if (away <= near - air || from >= far + air) return false;
  const lean = (x - root) / away ** 2;
  return root + lean * Math.max(from, near, 0) ** 2 < right + air && root + lean * Math.min(far, away) ** 2 > left - air;
}
export const touch = (a: Box, b: Box, side: number, over: number) =>
  a.left < b.right + side && b.left < a.right + side && a.near < b.far + over && b.near < a.far + over;
/** Where a trail goes behind something, from the horizon outwards. */
export function gapsOf(star: Seat, boxes: Box[]): [from: number, to: number][] {
  const gaps: [from: number, to: number][] = [];
  for (const { near, far } of boxes.filter((box) => crosses(star, box, 5)).sort((a, b) => a.near - b.near)) {
    const last = gaps.at(-1);
    if (last && near - AROUND < last[1] + SHORT) last[1] = Math.max(last[1], far + AROUND);
    else gaps.push([near - AROUND, far + AROUND]);
  }
  return gaps;
}

function put(star: Unseated, root: number, further: number): Seat {
  const away = star.due + further;
  const x = root + leanOf(away);
  const lift = Math.max(0, star.high / 2 + FLOOR - away);
  const left = x + star.r + TO_NAME;
  const near = away + lift - star.high / 2;
  const body = { left: x - star.r, right: x + star.r, near: away - star.r, far: away + star.r };
  return { ...star, away, x, root, lift, left, right: left + star.words, near, far: near + star.high, body };
}

/** Whether a star that has hardly moved reaches across the horizon, into something on the other side. */
const reaches = ({ body }: Seat, other: Seat) => (body.near < 3 && other.root > body.left - 4 && other.root < body.right + 4)
  || [other, other.body].some((o) => body.left < o.right + 4 && o.left < body.right + 4 && body.near + o.near < 4);

/** What it costs to have these two next to each other. */
function between(a: Seat, b: Seat): number {
  const apart = Math.abs(a.root - b.root);
  if (a.up !== b.up) {
    if (reaches(a, b) || reaches(b, a)) return NEVER;
    return apart < 9 ? 16 : 0; // two trails that would look like one line
  }
  const [outer, inner] = a.due > b.due || (a.due === b.due && a.away > b.away) ? [a, b] : [b, a];
  if (outer.away - inner.away < Math.min(OUT, outer.due - inner.due)) return PASSED;
  if (touch(a, b, 9, 1) || touch(a, b.body, 11, 3) || touch(b, a.body, 11, 3) || touch(a.body, b.body, 9, 9)) return NEVER;
  const tail = outer.away - TAIL;
  if (crosses(outer, inner, 5, tail) || crosses(outer, inner.body, 5, tail)) return NEVER;
  // A trail through another star would look like a line between the two.
  let cost = crosses(outer, inner.body, 9) ? 60 : crosses(outer, inner, 5) ? 45 : 0;
  cost += Math.max(0, 20 - apart) * 1.5;
  // Stars right above each other would look like a list, and close ones like a heap.
  if (outer.away - inner.away < 120) cost += Math.max(0, 26 - Math.abs(a.x - b.x)) * 0.6;
  const side = Math.max(0, a.body.left - b.right, b.body.left - a.right);
  const over = Math.max(0, a.near - b.far, b.near - a.far);
  return cost + 160 / (8 + Math.hypot(side, over));
}

/** Everything a place costs, given where the others are. It stops counting at `limit`. */
function priceOf(seat: Seat, others: Seat[], { walls, leave }: Rules, limit: number): number {
  let cost = seat.pull * Math.abs(seat.root - seat.wish) + (seat.root === seat.wish ? 0 : leave) + FURTHER * (seat.away - seat.due);
  const wall = walls[seat.up ? 0 : 1];
  if (touch(seat, wall, 24, 8) || touch(seat.body, wall, 16, 8) || crosses(seat, wall, 6, seat.away - TAIL)) cost += NEVER;
  for (const other of others) {
    if (cost >= limit) break;
    cost += between(seat, other);
  }
  return cost;
}
const costOf = (seats: Seat[], among: Seat[], rules: Rules, limit = Infinity) => seats.reduce((cost, s) => {
  if (cost >= limit) return cost;
  return cost + priceOf(s, among.filter((o) => o !== s), rules, limit);
}, 0);

/** The best place for one star, when the others stay where they are. */
function seatFor(star: Unseated, others: Seat[], rules: Rules): Seat {
  // The ones at the same height are in the way most often, so they come first.
  const near = [...others].sort((a, b) => Math.abs(a.away - star.due) - Math.abs(b.away - star.due));
  let best = put(star, star.wish, MOST);
  let price = Infinity;
  for (let further = 0; further <= MOST && FURTHER * further < price; further += OUT) {
    if (price < PASSED && further > best.away - best.due + 2 * OUT) break;
    const first = rules.left + star.r;
    const last = Math.max(first, rules.right - leanOf(star.due + further) - star.r - TO_NAME - star.words);
    const start = Math.min(last, Math.max(first, star.wish));
    for (let step = 0; step <= Math.max(last - start, start - first); step += ASIDE) {
      const least = FURTHER * further + star.pull * step + (step ? rules.leave : 0);
      if (least >= price) break;
      for (const root of step ? [start - step, start + step] : [start]) {
        if (root < first || root > last) continue;
        const seat = put(star, root, further);
        const total = priceOf(seat, near, rules, price);
        if (total < price) { price = total; best = seat; }
      }
    }
  }
  return best;
}

/** Moves a whole sector sideways, when that is better for all of its stars together. */
function shift(seats: Seat[], team: number, rules: Rules): Seat[] {
  const others = seats.filter((s) => s.team !== team);
  const own = seats.filter((s) => s.team === team);
  let best = seats;
  let price = costOf(own, seats, rules);
  for (let by = -10 * ASIDE; by <= 10 * ASIDE; by += ASIDE) {
    if (!by || own.some((s) => s.root + by < rules.left + s.r || s.right + by > rules.right)) continue;
    const moved = own.map((s) => put(s, s.root + by, s.away - s.due));
    const all = [...others, ...moved];
    const total = costOf(moved, all, rules, price);
    if (total < price) { price = total; best = all; }
  }
  return best;
}

/**
 * Each star in turn takes the best place that the others leave it, and then each
 * sector as a whole, until nobody wants to move any more. `clean` says whether
 * everything has its own place now.
 */
export function seatsFor(stars: Unseated[], rules: Rules): { seats: Seat[]; cost: number; clean: boolean } {
  const order = [...stars].sort((a, b) => a.due - b.due);
  let seats: Seat[] = [];
  for (let round = 0; round < 6; round++) {
    const before = new Map(seats.map((s) => [s.id, s]));
    for (const star of order) {
      const others = seats.filter((s) => s.id !== star.id);
      seats = [...others, seatFor(star, others, rules)];
    }
    for (const team of new Set(stars.map((s) => s.team))) seats = shift(seats, team, rules);
    if (seats.every((s) => { const b = before.get(s.id); return b?.root === s.root && b.away === s.away; })) break;
  }
  const cost = costOf(seats, seats, rules);
  return { seats, cost, clean: cost < PASSED };
}
