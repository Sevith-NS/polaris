/** A video on YouTube. `title` and `by` are exactly as YouTube shows them, because its rules ask for that. */
export type Video = { id: string; title: string; by: string };

/** A Reddit thread, with its title as Reddit shows it, or a community, with what people talk about there. Picked by hand. */
export type Thread = { title: string; where: string; url: string };

/** The words and links around a lesson's game. The game itself is in components/learn/labs. */
export type LessonContent = {
  /** The page's one big sentence. */
  headline: string;
  /** What to do first, in a line. */
  intro: string;
  videos: Video[];
  threads: Thread[];
};
