import { direction } from '@/lib/format';
import { scatter } from '@/lib/sky';
import { crosses, type Box, type Seat } from './seats';

/** A smaller holding, without a name. `y` is counted from the horizon, and up is minus. */
export type Small = { id: string; move: number; x: number; y: number };

const PLACES = 36; // how many places each one looks at
const BEYOND = 44; // how far they may stand outside the outermost name

/** From a point to a box, 0 inside. */
const toBox = (x: number, away: number, b: Box) => Math.hypot(Math.max(0, b.left - x, x - b.right), Math.max(0, b.near - away, away - b.far));

/**
 * The stars without a name keep their distance from the horizon too. Of a few dozen
 * places at that height, each takes the one with the most room around it.
 */
export function smallStars(stars: { id: string; move: number; away: number }[], seats: Seat[], { walls, ends, left, width }: {
  walls: [up: Box, down: Box];
  /** How far out the names go, in both halves. */
  ends: number[];
  left: number; width: number;
}): Small[] {
  const taken: Small[] = [];
  for (const { id, move, away: due } of stars) {
    const up = direction(move) !== 'down';
    const half = seats.filter((s) => s.up === up);
    const end = ends[up ? 0 : 1];
    // One that moved further than every star with a name stands a little outside, and never in a straight row.
    const away = Math.max(6, due > end ? end + (BEYOND * (due - end)) / (due - end + BEYOND) : due);
    const room = (x: number, at: number) => Math.min(
      toBox(x, at, walls[up ? 0 : 1]), ...half.flatMap((s) => [toBox(x, at, s), toBox(x, at, s.body) - 8]),
      ...taken.map((s) => Math.hypot(s.x - x, (Math.abs(s.y) - at) / 2) - 3), // half, or they stand in columns
      half.some((s) => crosses(s, { left: x - 4, right: x + 4, near: at - 4, far: at + 4 }, 3)) ? 4 : Infinity,
    );
    let best = { x: left, at: away, room: -1 };
    for (let further = 0; further <= 40 && best.room < 9; further += 10) {
      for (let i = 0; i < PLACES; i++) {
        const x = left + 10 + scatter(`${id}${i}`) * (width - left - 20);
        const found = Math.min(40, room(x, away + further));
        if (found > best.room) best = { x, at: away + further, room: found };
      }
    }
    taken.push({ id, move, x: best.x, y: up ? -best.at : best.at });
  }
  return taken;
}
