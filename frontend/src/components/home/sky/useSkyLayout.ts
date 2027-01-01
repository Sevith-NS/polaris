import { useState } from 'react';
import { layout, type Input, type Layout } from './layout';

/** The place of every star, or null while the sky has no width. When only the prices change, each stays near the place it had. */
export function useSkyLayout(input: Input): Layout | null {
  const [now, setNow] = useState<{ input: Input; sky: Layout } | null>(null);
  if (!input.width || now?.input === input) return now?.sky ?? null;
  const sameRoom = now?.input.width === input.width && now.input.left === input.left;
  const sky = layout(input, sameRoom ? now.sky : undefined);
  setNow({ input, sky });
  return sky;
}
