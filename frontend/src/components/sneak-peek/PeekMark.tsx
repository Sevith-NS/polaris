import { Lock } from '@/components/ui/icons';

/** Says that this is only a sneak peek, with the same small lock as in the menu. */
export function PeekMark() {
  return <span className="inline-flex items-center gap-1.5"><Lock size={14} />Sneak peek</span>;
}
