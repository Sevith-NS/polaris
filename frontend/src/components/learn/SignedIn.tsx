'use client';

import dynamic from 'next/dynamic';

/*
 * What only a signed-in person needs on Learn. A visitor doesn't download it,
 * and that only works from a client file: in a server file, `dynamic` still
 * sends the code to everyone.
 */
export const AppFrame = dynamic(() => import('@/components/shell/SignedInFrame').then((m) => m.SignedInFrame));
export const Because = dynamic(() => import('./Because').then((m) => m.Because));
