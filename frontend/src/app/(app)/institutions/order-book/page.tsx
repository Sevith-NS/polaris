import { Gate } from '@/components/sneak-peek/Gate';
import OrderBook from '@/paid/pages/order-book';

export default function OrderBookPage() {
  return <Gate page="order-book">{OrderBook && <OrderBook />}</Gate>;
}
