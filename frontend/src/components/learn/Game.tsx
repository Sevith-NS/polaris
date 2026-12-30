'use client';

import { LABS } from './labs';

/** The game of one lesson. A client file, so a page downloads only its own game. */
export function Game({ id }: { id: string }) {
  const Lab = LABS[id];
  return <Lab />;
}
