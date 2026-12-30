import { direction, formatPct } from '@/lib/format';
import { largestFirst, limitOf, sectorsOf, type Star } from '@/lib/sky';
import { gapsOf, seatsFor, TO_NAME, touch, type Box, type Rules, type Seat, type Unseated } from './seats';
import { smallStars, type Small } from './smallStars';

/** A star with a name, in its place. `y` is counted from the horizon, and up is minus. */
export type Named = {
  id: string; name: string; move: number; r: number;
  sector: string | null;
  y: number;
  /** Where its trail leaves the horizon, and how much further right the star is. */
  root: number; lean: number;
  /** Where its trail goes behind something, counted from the horizon. */
  gaps: [from: number, to: number][];
  /** How far up or down its name is moved, and the most room it has. */
  shift: number; room: number;
  /** Whether another star is so close that both need a smaller target. */
  tight: boolean;
};
export type Layout = {
  height: number;
  /** Where the horizon runs, from the top. */
  horizon: number;
  /** The one that rose most comes first. */
  stars: Named[];
  small: Small[];
};
export type Input = {
  stars: Star[];
  width: number;
  /** Where the sky starts. What is left of that belongs to the words beside it. */
  left: number;
  /** All stars are one size. */
  even: boolean;
  phone: boolean;
  /** Whether everything is a size larger. */
  large: boolean;
  /** How far the best and the worst star may be apart. */
  tall: number;
  /** The two counts at one end of the horizon, and the room they take. */
  counts: { side: 'left' | 'right'; wide: number; high: [up: number, down: number] };
};

const MOST = 12; // names, and up to two more
const PER_POINT = 170; // the most pixels for one percent, so a quiet day looks quiet
const INSIDE = 46; // between two stars of a sector, where there's room
const UNEVEN = 0.3; // what a pixel away from the middle costs
const EDGE = 14; // between the outermost star and the end of the picture
export const TO_SECTOR = 7; // from a number to the sector beside it

let pen: CanvasRenderingContext2D | null = null;
export function textWidth(text: string, size = 14, weight = 400): number {
  if (typeof document === 'undefined') return text.length * size * 0.55;
  pen ??= document.createElement('canvas').getContext('2d');
  if (!pen) return text.length * size * 0.55;
  pen.font = `${weight} ${size}px "Helvetica Neue", Helvetica, Arial, sans-serif`;
  return pen.measureText(text).width;
}
const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);
const isUp = (move: number) => direction(move) !== 'down';

/** Who gets a name, and how far from the horizon each move belongs. */
function heightsOf({ stars, tall }: Input) {
  const moved = stars.filter((s): s is Star & { move: number } => s.move !== null).sort(largestFirst);
  // Whoever rose or fell most always has a name, because that's the star people ask about.
  const furthest = ['up', 'down'].flatMap((way) => moved.filter((s) => direction(s.move) === way).sort((a, b) => Math.abs(b.move) - Math.abs(a.move)).slice(0, 1));
  const named = [...new Set([...moved.slice(0, MOST), ...furthest])];
  const limit = limitOf(moved.map((s) => s.move));
  const held = (move: number) => (direction(move) === 'flat' ? 0 : Math.min(limit, Math.abs(move)));
  const [up, down] = [true, false].map((way) => Math.max(0, ...named.filter((s) => isUp(s.move) === way).map((s) => held(s.move))));
  const perPoint = Math.min(PER_POINT, tall / (up + down || 1));
  return { moved, named, rest: moved.filter((s) => !named.includes(s)), heightOf: (move: number) => held(move) * perPoint, up: up * perPoint, down: down * perPoint };
}

/** About how high the sky will be. The server can't measure text, so this doesn't need any. */
export function roughHeight(input: Input): number {
  const { up, down } = heightsOf(input);
  const [above, below] = input.counts.high;
  return Math.round(2 * EDGE + Math.max(above + 8, up + 18) + Math.max(below + 8, down + 18));
}

/** `lines` is how wide its name is, and its number with its sector. */
type Face = Pick<Named, 'id' | 'name' | 'sector' | 'move' | 'r'> & { lines: [name: number, number: number] };

/** The stars with a name, sector by sector, with everything measured. */
function sectorsWith(moved: Star[], named: Star[], { even, phone, large }: Input): Face[][] {
  // All of them decide what a sector is called, as in the headline. Banks are "Financials" as soon as there's an insurer too.
  const nameOf = new Map(sectorsOf(moved).flatMap((g) => g.stars.map((s) => [s.id, g.label])));
  const full = Math.max(...named.map((s) => s.value), 0) || 1;
  const radius = (value: number) => (even ? (large ? 8.5 : 7) : Math.max(phone ? 4.5 : 5, (phone ? 11 : 13) * Math.sqrt(value / full)));
  return sectorsOf(named).map(({ stars }) => stars.map(({ id, name, move, value }) => {
    const sector = nameOf.get(id) ?? null;
    const number = 15 + textWidth(formatPct(move)) + (sector ? TO_SECTOR + textWidth(sector, 12) : 0);
    return { id, name, sector, move: move!, r: radius(value), lines: [Math.ceil(textWidth(name, large ? 16 : 14, 500)), Math.ceil(number)] };
  }));
}

/**
 * Where the stars would like to stand: sector by sector, with more room between two sectors than inside one.
 * In a sector the outermost is on the left. Trails lean to the right and names stand on the right, so none is in the way.
 */
function wishesFor(groups: Face[][], from: number, to: number): Map<string, number> {
  const places = groups.map((faces) => [true, false].flatMap((up) => faces.filter((f) => isUp(f.move) === up)
    .sort((a, b) => Math.abs(b.move) - Math.abs(a.move)).map((f, i) => ({ id: f.id, at: (i + (up ? 0 : 0.5)) * INSIDE }))));
  const wide = groups.map((faces) => Math.max(...faces.map((f) => 2 * f.r + TO_NAME + Math.max(...f.lines))));
  const inner = places.map((list) => Math.max(...list.map((p) => p.at)));
  const gap = Math.max(16, Math.min(90, (to - from - sum(wide) - sum(inner)) / Math.max(1, groups.length - 1)));
  const starts = groups.map((_, i) => sum(wide.slice(0, i)) + sum(inner.slice(0, i)) + gap * i);
  const squeeze = Math.min(1, (to - from - wide.at(-1)!) / (starts.at(-1)! + inner.at(-1)! || 1));
  return new Map(places.flatMap((list, i) => list.map(({ id, at }) => [id, from + (starts[i] + at) * squeeze])));
}

/** How far the stars of both halves are from the middle on average, so that no side of the sky stays empty. */
const lopsided = (seats: Seat[], middle: number) => sum([true, false].map((up) => {
  const half = seats.filter((s) => s.up === up);
  return half.length > 2 ? Math.abs(sum(half.map((s) => s.x)) / half.length - middle) : 0;
}));

/** With `last`, every star stays as near as it can to where it was, so a new price doesn't rearrange the sky. */
export function layout(input: Input, last?: Layout): Layout {
  const { width, left, large, counts } = input;
  const { moved, named: chosen, rest, heightOf } = heightsOf(input);
  const groups = sectorsWith(moved, chosen, input);

  const atLeft = counts.side === 'left';
  const from = left + (atLeft ? counts.wide + 32 : 8);
  const wall = { left: atLeft ? left : width - counts.wide, right: atLeft ? left + counts.wide : width, near: 0 };
  const walls: [Box, Box] = [{ ...wall, far: counts.high[0] }, { ...wall, far: counts.high[1] }];
  const rules: Rules = { walls, left: from - 8, right: width, leave: last ? 90 : 0 };
  const search = (wishes: Map<string, number>) => seatsFor(groups.flatMap((faces, team) => faces.map(({ id, move, r, lines }): Unseated => ({
    id, up: isUp(move), due: heightOf(move), r, words: Math.min(Math.max(...lines), width - left - 2 * r - TO_NAME - 30), high: large ? 40 : 36, team, wish: wishes.get(id)!, pull: last ? 0.2 : 0.06,
  }))), rules);
  // The sectors are tried in four orders, and the calmest and most even sky wins.
  const uneven = ({ seats, cost }: { seats: Seat[]; cost: number }) => cost + UNEVEN * lopsided(seats, (from + width) / 2);
  const largeInside = [...groups.filter((_, i) => i % 2).reverse(), ...groups.filter((_, i) => i % 2 === 0)];
  const { seats, clean } = last ? search(new Map([...wishesFor(groups, from, width), ...last.stars.map((s) => [s.id, s.root] as const)]))
    : [groups, largeInside].flatMap((order) => [order, [...order].reverse()]).map((order) => search(wishesFor(order, from, width))).sort((a, b) => uneven(a) - uneven(b))[0];
  if (last && !clean) return layout(input); // some of them can't stay, so all of them look for a new place

  const faces = groups.flat();
  // What a trail goes behind: a star, its name, and its number. They count one by one, because one of the two lines is often much shorter.
  const partsOf = (s: Seat): Box[] => {
    const [name, number] = faces.find((f) => f.id === s.id)!.lines;
    const middle = (s.near + s.far) / 2;
    const [inner, outer] = s.up ? [number, name] : [name, number];
    return [s.body, { left: s.left, right: s.left + inner, near: s.near, far: middle }, { left: s.left, right: s.left + outer, near: middle, far: s.far }];
  };
  const named = faces.map(({ lines, ...face }): Named => {
    const s = seats.find((o) => o.id === face.id)!;
    const way = s.up ? -1 : 1;
    const inTheWay = seats.filter((o) => o !== s && o.up === s.up && o.away < s.away).flatMap(partsOf);
    const target = { ...s, left: s.body.left };
    const tight = seats.some((o) => o !== s && o.up === s.up && touch(target, { ...o, left: o.body.left }, 8, 8));
    return { ...face, y: way * s.away, root: s.root, lean: s.x - s.root, gaps: gapsOf(s, [...inTheWay, walls[s.up ? 0 : 1]]), shift: way * s.lift, room: Math.min(Math.max(...lines), s.words), tight };
  }).sort((a, b) => b.move - a.move || a.y - b.y);

  const ends = [true, false].map((up) => Math.max(counts.high[up ? 0 : 1] + 8, ...seats.filter((s) => s.up === up).map((s) => Math.max(s.far, s.body.far))));
  const small = smallStars(rest.map((s) => ({ id: s.id, move: s.move, away: heightOf(s.move) })), seats, { walls, ends, left, width });
  const [top, bottom] = ends.map((end, i) => EDGE + Math.max(end, ...small.map((s) => (i ? s.y : -s.y) + 6)));
  return { height: top + bottom, horizon: top, small, stars: named };
}
