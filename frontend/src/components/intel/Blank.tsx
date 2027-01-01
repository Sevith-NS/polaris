import { UNAVAILABLE } from '@/lib/format';

/**
 * A figure that isn't known, in a table where the word would crowd the row: an
 * empty cell to look at, "Unavailable" to a screen reader. Give the scrolling
 * box around the table `relative`, or the hidden word can widen the page.
 */
export function Blank() {
  return <span className="sr-only">{UNAVAILABLE}</span>;
}
