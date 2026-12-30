import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { LessonView } from '@/components/learn/LessonView';
import { standing, unlocked } from '@/lib/access';
import { CONTENT } from '@/lib/learn/content';
import { lessonOf, OPEN } from '@/lib/learn/lessons';
import { videoViews } from '@/lib/learn/youtube';
import { lessonsFor } from '@/lib/sneak-peek';

type Props = { params: Promise<{ lesson: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lesson: id } = await params;
  const lesson = OPEN.includes(id) ? lessonOf(id) : undefined;
  return lesson ? { title: lesson.title, description: `${CONTENT[id].headline} ${lesson.play}` } : {};
}

export default async function LessonPage({ params }: Props) {
  const { lesson: id } = await params;
  if (!OPEN.includes(id)) notFound();
  const mine = lessonsFor(await unlocked());
  return <LessonView id={id} views={await videoViews()} mine={mine} standing={mine.includes(id) ? null : await standing()} />;
}
