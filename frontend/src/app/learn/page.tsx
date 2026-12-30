import type { Metadata } from 'next';
import { LearnMap } from '@/components/learn/LearnMap';
import { MorePlaces } from '@/components/learn/MorePlaces';
import { Because } from '@/components/learn/SignedIn';
import { unlocked } from '@/lib/access';
import { viewer } from '@/lib/learn/viewer';
import { lessonsFor } from '@/lib/sneak-peek';

export const metadata: Metadata = {
  title: 'Learn',
  description: 'Learn how institutions invest, one small game at a time. Two are open to everyone, on fees and on who moves India’s market.',
};

export default async function LearnPage() {
  const { inApp } = await viewer();
  const mine = lessonsFor(await unlocked());
  return (
    <LearnMap mine={mine}>
      {inApp && <Because mine={mine} />}
      <MorePlaces />
    </LearnMap>
  );
}
