'use client';

import { useEffect, type ReactNode } from 'react';
import { purgeOtherUsers, setStorageUser } from '@/lib/browser';
import { setApiCacheUser } from '@/lib/useApi';

/**
 * Scopes browser storage, and the in-memory API cache, to the signed-in user.
 * Both are set while rendering, before any child reads them; storage entries
 * belonging to anyone else who used this browser (and pre-scoping keys) are
 * removed after mount. `userId` is null for a visitor, on a page that's open to
 * everyone, so somebody who signed out in this tab isn't mistaken for one.
 */
export function UserStorage({ userId, children }: { userId: string | null; children: ReactNode }) {
  setStorageUser(userId);
  setApiCacheUser(userId);
  useEffect(() => { purgeOtherUsers(); }, [userId]);
  return children;
}
