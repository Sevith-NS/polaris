import type { ReactNode } from 'react';
import { standing, unlocked } from '@/lib/access';
import type { PageId } from '@/lib/sneak-peek';
import { SneakPeek } from './SneakPeek';

/**
 * Around everything on a page that isn't open yet. Everybody but the owner gets the sneak peek, and what's inside
 * isn't made. Its code isn't sent either, because the front doors in src/paid/pages fetch it only when they're opened.
 * A script's address still opens for anybody who has it. `children` is null in a copy of Polaris without the paid part.
 */
export async function Gate({ page, children }: { page: PageId; children: ReactNode }) {
  return children && (await unlocked()) ? children : <SneakPeek page={page} standing={await standing()} />;
}
