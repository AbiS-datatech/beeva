import { BRAND } from '../config/brand';
import { formatPrice } from '../config/brand';

/**
 * Text for the footer information pages. This is sample copy for a demonstration store:
 * have it reviewed (especially returns, privacy and terms) before real trading.
 */
const threshold = formatPrice(BRAND.shipping.freeShippingThreshold);
const charge = formatPrice(BRAND.shipping.deliveryCharge);

export const INFO_PAGES = {
  '/about': {
    title: `About ${BRAND.name}`,
    intro: `${BRAND.name} is a fashion store for men and women. ${BRAND.tagline}`,
    sections: [
      ['Our approach', 'We choose clothing and accessories for fit, fabric and the way they wear, from everyday essentials to occasion pieces for weddings and festivals.'],
      ['The collections', 'Men’s and women’s clothing, traditional and ethnic wear, and accessories: watches, bags, wallets, belts, sunglasses and jewellery.'],
    ],
  },
  '/contact': {
    title: 'Contact us',
    intro: 'We are happy to help with orders, sizing and returns.',
    sections: [
      ['Email', BRAND.contact.email],
      ['Phone', `${BRAND.contact.phone} (${BRAND.contact.hours})`],
      ['Order questions', 'Quote your order number (it starts with BEE-) so we can find your order quickly.'],
    ],
  },
  '/shipping-information': {
    title: 'Shipping information',
    intro: 'We deliver across India.',
    sections: [
      ['Delivery charges', `Delivery is free on orders above ${threshold}. Orders of ${threshold} or less pay a ${charge} delivery charge.`],
      ['Payment', 'Cash on delivery is available on every order. A demo payment option is provided for demonstration only; it does not charge money.'],
      ['Tracking', 'Follow your order status (Pending, Confirmed, Shipped, Delivered) under My orders.'],
    ],
  },
  '/return-policy': {
    title: 'Return policy',
    intro: 'Sample policy for this demonstration store.',
    sections: [
      ['Cancelling an order', 'You can cancel an order yourself while it is Pending or Confirmed. Items return to stock immediately. Once an order has shipped it can no longer be cancelled online.'],
      ['Returns after delivery', 'Please contact us with your order number. The return window and conditions will be published here before launch.'],
    ],
  },
  '/privacy-policy': {
    title: 'Privacy policy',
    intro: 'Sample policy for this demonstration store.',
    sections: [
      ['What we store', 'Your name, email, optional phone number, delivery addresses and order history. Passwords are stored only as secure hashes.'],
      ['Payments', 'No card details are collected or stored.'],
    ],
  },
  '/terms-and-conditions': {
    title: 'Terms and conditions',
    intro: 'Sample terms for this demonstration store.',
    sections: [
      ['Orders', 'Prices, stock and delivery charges are confirmed by our server when you place an order. An order is accepted once you receive an order number.'],
      ['Changes', 'Final terms will be published here before the store opens to customers.'],
    ],
  },
};
