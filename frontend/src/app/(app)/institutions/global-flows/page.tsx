import { Gate } from '@/components/sneak-peek/Gate';
import GlobalFlows from '@/paid/pages/global-flows';

export default function GlobalFlowsPage() {
  return <Gate page="global-flows">{GlobalFlows && <GlobalFlows />}</Gate>;
}
