/**
 * Central brand configuration.
 * Change the shop's name, tagline, contact details or store rules here
 * and every component updates. (index.html has one static <title> copy
 * that should be kept in sync with BRAND.title.)
 */

const FREE_SHIPPING_THRESHOLD = 1999;
const DELIVERY_CHARGE = 99;

const formatRupees = (amount) => `₹${amount.toLocaleString('en-IN')}`;

/** Formats a number as Indian rupees, e.g. 2299 -> ₹2,299. */
export const formatPrice = formatRupees;

export const BRAND = {
  name: 'BÉEVA',
  slug: 'beeva',
  tagline: 'Style that speaks.',
  title: 'BÉEVA | Style that speaks.',
  description:
    'BÉEVA is a premium fashion store for men and women: clothing and styling accessories.',

  currency: { code: 'INR', symbol: '₹', locale: 'en-IN' },

  // Display values only. The Flask backend recalculates delivery and totals.
  shipping: {
    freeShippingThreshold: FREE_SHIPPING_THRESHOLD,
    deliveryCharge: DELIVERY_CHARGE,
  },

  // Cart rules. The backend enforces the same limits in Phase 7.
  cart: {
    maxQuantityPerItem: 10,
  },

  // Placeholder contact details: replace before publishing.
  contact: {
    email: 'care@beeva.example',
    phone: '+91 00000 00000',
    hours: 'Monday to Saturday, 10:00 to 18:00 IST',
  },

  // Placeholder profile links: replace with the real BÉEVA accounts.
  social: [
    { label: 'Instagram', href: 'https://www.instagram.com/' },
    { label: 'Facebook', href: 'https://www.facebook.com/' },
    { label: 'Pinterest', href: 'https://www.pinterest.com/' },
    { label: 'YouTube', href: 'https://www.youtube.com/' },
  ],

  announcements: [
    {
      text: `Free shipping on orders above ${formatRupees(FREE_SHIPPING_THRESHOLD)}`,
      linkLabel: 'Shop new arrivals',
      to: '/products?collection=new-arrivals&sort=newest',
    },
    {
      text: 'Cash on delivery available on every order',
      linkLabel: 'Shipping information',
      to: '/shipping-information',
    },
    {
      text: 'New season pieces for men and women are in',
      linkLabel: 'Explore the edit',
      to: '/shop/women',
    },
  ],
};
