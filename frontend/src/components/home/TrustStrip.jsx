import { Headset, RotateCcw, ShieldCheck, Truck } from 'lucide-react';
import { BRAND, formatPrice } from '../../config/brand';
import './TrustStrip.css';

const ITEMS = [
  {
    id: 'shipping',
    Icon: Truck,
    title: 'Free shipping',
    text: `On every order above ${formatPrice(BRAND.shipping.freeShippingThreshold)}`,
  },
  {
    id: 'checkout',
    Icon: ShieldCheck,
    title: 'Secure checkout',
    text: 'Your account and order details stay protected',
  },
  {
    id: 'returns',
    Icon: RotateCcw,
    title: 'Easy returns',
    text: 'Simple returns on eligible orders',
  },
  {
    id: 'support',
    Icon: Headset,
    title: 'Customer support',
    text: BRAND.contact.hours,
  },
];

export default function TrustStrip() {
  return (
    <section className="trust" aria-label="Why shop with us">
      <ul className="container trust__list">
        {ITEMS.map(({ id, Icon, title, text }) => (
          <li key={id} className="trust__item">
            <Icon size={28} strokeWidth={1.25} aria-hidden="true" />
            <div>
              <p className="trust__title">{title}</p>
              <p className="trust__text">{text}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
