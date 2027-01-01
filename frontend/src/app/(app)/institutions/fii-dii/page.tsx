import { Gate } from '@/components/sneak-peek/Gate';
import FiiDii from '@/paid/pages/fii-dii';

export default function FiiDiiPage() {
  return <Gate page="fii-dii">{FiiDii && <FiiDii />}</Gate>;
}
