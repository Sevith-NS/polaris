import { Gate } from '@/components/sneak-peek/Gate';
import Ownership from '@/paid/pages/ownership';

export default function OwnershipPage() {
  return <Gate page="ownership">{Ownership && <Ownership />}</Gate>;
}
