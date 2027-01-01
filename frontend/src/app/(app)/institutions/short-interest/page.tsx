import { Gate } from '@/components/sneak-peek/Gate';
import ShortInterest from '@/paid/pages/short-interest';

export default function ShortInterestPage() {
  return <Gate page="short-interest">{ShortInterest && <ShortInterest />}</Gate>;
}
