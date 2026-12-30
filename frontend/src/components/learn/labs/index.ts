import dynamic from 'next/dynamic';
import type { ComponentType } from 'react';
import { LABS as MORE } from '@/paid/learn/labs';

/** Each lesson's game, loaded only on its own page. */
export const LABS: Record<string, ComponentType> = {
  fees: dynamic(() => import('./fees/Lab').then((m) => m.Lab)),
  'india-flows': dynamic(() => import('./india-flows/Lab').then((m) => m.Lab)),
  ...MORE,
};
