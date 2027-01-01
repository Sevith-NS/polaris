import type { Ref } from 'react';
import { Check } from '@/components/ui/icons';

export function Joined({ ref }: { ref?: Ref<HTMLParagraphElement> }) {
  return (
    <p ref={ref} tabIndex={ref ? -1 : undefined} className="flex gap-2.5 rounded-md text-body-sm text-fg">
      <Check size={18} className="mt-px shrink-0" />You’re on the waitlist. You’ll be among the first to get in.
    </p>
  );
}
