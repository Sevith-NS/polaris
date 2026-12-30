import clsx from 'clsx';

/** Sentiment as a word: the score alone means nothing to most readers. */
export function toneWord(score: number, threshold = 0.05): 'Positive' | 'Negative' | 'Neutral' {
  return score >= threshold ? 'Positive' : score <= -threshold ? 'Negative' : 'Neutral';
}

/**
 * A headline's tone from a sentiment model, on −1 to +1. Carried by arrow and
 * word as well as colour. The number stays out: overall tone runs from 0 to 100.
 */
export function Tone({ score, className }: { score: number; className?: string }) {
  const word = toneWord(score);
  const up = word === 'Positive';
  const down = word === 'Negative';
  return (
    <span className={clsx('inline-flex items-center gap-1 whitespace-nowrap text-table',
      up ? 'text-up' : down ? 'text-down' : 'text-fg-2', className)}>
      <span aria-hidden="true" className="text-[0.75em]">{up ? '▲' : down ? '▼' : ''}</span>
      <span>{word}</span>
    </span>
  );
}
