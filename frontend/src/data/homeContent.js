import { getImage } from '../config/images';

/** Editorial content for the homepage. Links use the routes from config/navigation.js. */

export const CATEGORY_CARDS = [
  {
    id: 'men',
    title: 'Men',
    text: 'Shirts, jackets and everyday essentials',
    to: '/shop/men',
    image: getImage('category-men', [480, 720, 1080]),
  },
  {
    id: 'women',
    title: 'Women',
    text: 'Dresses, tailoring and ethnic wear',
    to: '/shop/women',
    image: getImage('category-women', [480, 720, 1080]),
  },
  {
    id: 'accessories',
    title: 'Accessories',
    text: 'Watches, bags, jewellery and more',
    to: '/shop/accessories',
    image: getImage('category-accessories', [480, 720, 1080]),
  },
];

export const ACCESSORY_TILES = [
  { id: 'watches', label: 'Watches', to: '/shop/accessories/watches', image: getImage('accessory-watches', [320, 480, 720]) },
  { id: 'bags', label: 'Bags', to: '/shop/accessories/bags', image: getImage('accessory-bags', [320, 480, 720]) },
  { id: 'wallets', label: 'Wallets', to: '/shop/accessories/wallets', image: getImage('accessory-wallets') },
  { id: 'belts', label: 'Belts', to: '/shop/accessories/belts', image: getImage('accessory-belts', [320, 480, 720]) },
  { id: 'sunglasses', label: 'Sunglasses', to: '/shop/accessories/sunglasses', image: getImage('accessory-sunglasses', [320, 480, 720]) },
  { id: 'jewellery', label: 'Jewellery', to: '/shop/accessories/jewellery', image: getImage('accessory-jewellery', [320, 480, 720]) },
];

export const OCCASIONS = [
  {
    id: 'wedding',
    title: 'Wedding',
    text: 'Dressed for the celebration',
    to: '/products?collection=wedding',
    image: getImage('occasion-wedding', [480, 720, 1080]),
  },
  {
    id: 'party',
    title: 'Party',
    text: 'After-dark statements',
    to: '/products?collection=party',
    image: getImage('occasion-party', [480, 720, 1080]),
  },
  {
    id: 'vacation',
    title: 'Vacation',
    text: 'Light layers for the journey',
    to: '/products?collection=vacation',
    image: getImage('occasion-vacation', [480, 720, 1080]),
  },
  {
    id: 'everyday',
    title: 'Everyday edit',
    text: 'The pieces you reach for daily',
    to: '/products?collection=everyday',
    image: getImage('occasion-everyday', [480, 720, 1080]),
  },
];

export const PROMO = {
  title: 'The Winter Edit',
  text: 'Jackets, layers and knitwear for the colder months, with up to 20% off selected styles until 30 November.',
  cta: 'Shop the edit',
  to: '/shop/men/jackets',
  image: getImage('promo-winter', [600, 900, 1200]),
};
