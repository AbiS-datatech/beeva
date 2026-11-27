import { BRAND } from './brand';

/**
 * Single source of truth for category navigation.
 * The desktop mega menu and the mobile drawer both render from NAV_SECTIONS.
 *
 * URL pattern: /shop/:section/:category
 *   section  = men | women | accessories
 *   category = slug such as t-shirts, sarees, watches
 */

export const NAV_SECTIONS = [
  {
    id: 'men',
    label: 'Men',
    path: '/shop/men',
    groups: [
      {
        title: 'Clothing',
        path: '/shop/men/clothing',
        columns: 1,
        links: [
          { label: 'T-shirts', path: '/shop/men/t-shirts' },
          { label: 'Shirts', path: '/shop/men/shirts' },
          { label: 'Jeans', path: '/shop/men/jeans' },
          { label: 'Trousers', path: '/shop/men/trousers' },
          { label: 'Jackets', path: '/shop/men/jackets' },
        ],
      },
      {
        title: 'Accessories',
        path: '/shop/men/accessories',
        columns: 1,
        links: [],
        blurb: 'Watches, wallets, belts and more to finish the look.',
      },
    ],
    feature: {
      title: 'The men’s edit',
      text: 'Considered essentials, cut to last season after season.',
      cta: 'Shop new arrivals',
      path: '/shop/men?sort=newest',
    },
  },
  {
    id: 'women',
    label: 'Women',
    path: '/shop/women',
    groups: [
      {
        title: 'Clothing',
        path: '/shop/women/clothing',
        columns: 1,
        links: [
          { label: 'Dresses', path: '/shop/women/dresses' },
          { label: 'Tops', path: '/shop/women/tops' },
          { label: 'Jeans', path: '/shop/women/jeans' },
          { label: 'Kurtis', path: '/shop/women/kurtis' },
          { label: 'Sarees', path: '/shop/women/sarees' },
          { label: 'Ethnic wear', path: '/shop/women/ethnic-wear' },
        ],
      },
      {
        title: 'Accessories',
        path: '/shop/women/accessories',
        columns: 1,
        links: [],
        blurb: 'Handbags, jewellery, sunglasses and finishing touches.',
      },
    ],
    feature: {
      title: 'The women’s edit',
      text: 'From everyday tailoring to occasion wear, curated for the season.',
      cta: 'Shop new arrivals',
      path: '/shop/women?sort=newest',
    },
  },
  {
    id: 'accessories',
    label: 'Accessories',
    path: '/shop/accessories',
    groups: [
      {
        title: 'Shop accessories',
        path: '/shop/accessories',
        columns: 2,
        links: [
          { label: 'Watches', path: '/shop/accessories/watches' },
          { label: 'Bags', path: '/shop/accessories/bags' },
          { label: 'Wallets', path: '/shop/accessories/wallets' },
          { label: 'Belts', path: '/shop/accessories/belts' },
          { label: 'Sunglasses', path: '/shop/accessories/sunglasses' },
          { label: 'Jewellery', path: '/shop/accessories/jewellery' },
        ],
      },
    ],
    feature: {
      title: 'Finishing touches',
      text: 'The details that make an outfit feel like yours.',
      cta: 'Shop best sellers',
      path: '/shop/accessories?sort=popular',
    },
  },
];

/** Informational pages linked from the footer. */
export const STATIC_PAGES = [
  { path: '/about', title: `About ${BRAND.name}` },
  { path: '/contact', title: 'Contact us' },
  { path: '/shipping-information', title: 'Shipping information' },
  { path: '/return-policy', title: 'Return policy' },
  { path: '/privacy-policy', title: 'Privacy policy' },
  { path: '/terms-and-conditions', title: 'Terms and conditions' },
];

export const FOOTER_GROUPS = [
  {
    title: 'Shop',
    links: [
      { label: 'Men', path: '/shop/men' },
      { label: 'Women', path: '/shop/women' },
      { label: 'Accessories', path: '/shop/accessories' },
      { label: 'New arrivals', path: '/products?collection=new-arrivals&sort=newest' },
    ],
  },
  {
    title: 'Customer service',
    links: [
      { label: 'Contact us', path: '/contact' },
      { label: 'Shipping information', path: '/shipping-information' },
      { label: 'Return policy', path: '/return-policy' },
      { label: 'Privacy policy', path: '/privacy-policy' },
      { label: 'Terms and conditions', path: '/terms-and-conditions' },
    ],
  },
  {
    title: BRAND.name,
    links: [{ label: `About ${BRAND.name}`, path: '/about' }],
  },
];
