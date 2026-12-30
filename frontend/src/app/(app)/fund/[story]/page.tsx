import type { Metadata } from 'next';
import { Gate } from '@/components/sneak-peek/Gate';
import { unlocked } from '@/lib/access';
import Story, { titleOf } from '@/paid/pages/story';

type Props = { params: Promise<{ story: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const title = (await unlocked()) && titleOf((await params).story);
  return title ? { title } : {};
}

export default async function StoryPage({ params }: Props) {
  const { story } = await params;
  return <Gate page="fund">{Story && <Story id={story} />}</Gate>;
}
