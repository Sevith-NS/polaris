import { Change } from '@/components/ui/Change';
import Sparkline, { changeOver } from '@/components/ui/Sparkline';

/** A card's price line, with what it covers and how far it moved in words. */
export function TrendLine({ closes }: { closes: number[] }) {
  const moved = changeOver(closes);
  if (moved === null) return null;
  return (
    <div className="flex flex-col gap-1">
      <Sparkline data={closes} />
      <p className="text-caption text-fg-3">Last {closes.length} trading days, <Change pct={moved} /></p>
    </div>
  );
}
