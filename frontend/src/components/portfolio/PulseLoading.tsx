import { Skeleton } from '@/components/ui/States';

/**
 * The summary card's shape in grey bars, so the tabs below stay where they are
 * when the numbers arrive. Two of its lines wrap on the narrowest phones: min-[380px].
 */
export function PulseLoading() {
  return (
    <div className="glass rounded-2xl p-5 md:p-6">
      <div className="mb-4 flex min-h-11 items-center justify-between lg:min-h-8 gap-3">
        <Skeleton className="h-6 w-16 shrink-0" />
        <Skeleton className="h-8 w-56 min-[380px]:h-6" />
      </div>
      <div className="flex flex-wrap items-end gap-x-10 gap-y-4">
        {['min-h-11 w-60 md:min-h-[60px] md:w-80', 'h-7 w-60', 'h-7 w-28', 'h-7 w-20'].map((value) => (
          <div key={value} className="flex flex-col gap-1">
            <Skeleton className="h-4 w-20" />
            <Skeleton className={value} />
          </div>
        ))}
      </div>
      <Skeleton className="mt-3 h-8 w-64 max-w-full min-[380px]:h-4" />
    </div>
  );
}
