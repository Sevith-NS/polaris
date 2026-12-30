import { Gate } from '@/components/sneak-peek/Gate';
import Fund from '@/paid/pages/fund';

/** Pick a stretch of real history to run a made-up hedge fund through (docs/DESIGN.md §9.8). */
export default function FundPage() {
  return <Gate page="fund">{Fund && <Fund />}</Gate>;
}
