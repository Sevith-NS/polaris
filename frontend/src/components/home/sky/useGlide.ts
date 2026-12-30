'use client';

import { useEffect, useEffectEvent, useRef, useState } from 'react';

const MS = 900;
const ease = (t: number) => 1 - (1 - t) ** 4;

/**
 * What is drawn right now: how far each star is from the horizon. `open` runs
 * from 0 to 1 once, while the sky opens.
 */
type Glide = { at: Map<string, number>; open: number };

/**
 * A star that has just appeared starts on the horizon, and one whose price
 * changed leaves from where it is, so nothing jumps. With `still` (reduced
 * motion) all of them are simply in place.
 */
export function useGlide(goals: Map<string, number>, still: boolean): Glide {
  const [now, setNow] = useState<Glide>(() => ({ at: new Map(), open: 0 }));
  const latest = useRef(now);
  const target = useEffectEvent(() => goals);
  const where = JSON.stringify([...goals]); // the page renders often, but only a new place is a reason to move
  useEffect(() => {
    if (still) return;
    const goals = target();
    const from = latest.current;
    const toward = (start: number, end: number, t: number) => start + (end - start) * ease(t);
    let began = 0;
    let frame = requestAnimationFrame(function step(time) {
      began ||= time;
      const t = Math.min(1, (time - began) / MS);
      latest.current = {
        at: new Map([...goals].map(([id, goal]) => [id, toward(from.at.get(id) ?? 0, goal, t)])),
        open: toward(from.open, 1, t),
      };
      setNow(latest.current);
      if (t < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [where, still]);
  return still ? { at: goals, open: 1 } : now;
}
