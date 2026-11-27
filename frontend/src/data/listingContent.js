import { BRAND } from '../config/brand';

/** Copy and option lists used by the product listing pages. */

export const SECTION_COPY = {
  men: {
    title: 'Men',
    description: 'Shirts, jackets, trousers and traditional wear, cut for everyday confidence.',
  },
  women: {
    title: 'Women',
    description: 'Dresses, tailoring, kurtis and sarees, designed to move from day to evening.',
  },
  accessories: {
    title: 'Accessories',
    description: 'Watches, bags, wallets, belts, sunglasses and jewellery to finish the look.',
  },
};

export const CATEGORY_LABELS = {
  clothing: 'Clothing',
  accessories: 'Accessories',
  't-shirts': 'T-shirts',
  shirts: 'Shirts',
  jeans: 'Jeans',
  trousers: 'Trousers',
  jackets: 'Jackets',
  'traditional-wear': 'Traditional wear',
  dresses: 'Dresses',
  tops: 'Tops',
  kurtis: 'Kurtis',
  sarees: 'Sarees',
  'ethnic-wear': 'Ethnic wear',
  'co-ord-sets': 'Co-ord sets',
  watches: 'Watches',
  bags: 'Bags',
  wallets: 'Wallets',
  belts: 'Belts',
  sunglasses: 'Sunglasses',
  jewellery: 'Jewellery',
};

export const CATEGORY_DESCRIPTIONS = {
  clothing: 'Everything to wear, from daily essentials to occasion pieces.',
  accessories: 'Considered finishing touches for every outfit.',
  't-shirts': 'Soft, well-fitting tees and polos for everyday wear.',
  shirts: 'Crisp, casual and printed shirts in breathable fabrics.',
  jeans: 'Well-cut denim in comfortable, lasting fits.',
  trousers: 'Tailored trousers with a clean line and an easy drape.',
  jackets: 'Blazers, bombers and outerwear for every season.',
  'traditional-wear': 'Kurtas and festive sets for celebrations and everyday.',
  dresses: 'Dresses for daytime, holidays and evenings out.',
  tops: 'Shirts and tops to wear with everything.',
  kurtis: 'Comfortable, beautifully finished kurtis for everyday elegance.',
  sarees: 'Handloom and silk sarees for weddings and festivals.',
  'ethnic-wear': 'Festive dresses and ethnic wear for celebrations.',
  'co-ord-sets': 'Matching sets that look polished with no effort.',
  watches: 'Timepieces with a clean, lasting design.',
  bags: 'Totes, crossbodies and weekenders in quality leather.',
  wallets: 'Slim, durable wallets in soft leather.',
  belts: 'Leather belts with minimal, lasting buckles.',
  sunglasses: 'UV-protective frames in timeless shapes.',
  jewellery: 'Necklaces, rings and sets to layer or wear alone.',
};

export const COLLECTIONS = {
  wedding: { title: 'Wedding', description: 'Dressed for the celebration: tailoring, festive wear and finishing pieces.' },
  party: { title: 'Party', description: 'After-dark statements for evenings that run late.' },
  vacation: { title: 'Vacation', description: 'Light layers and easy pieces for the journey.' },
  everyday: { title: 'Everyday edit', description: 'The pieces you reach for daily, made to be worn on repeat.' },
  'new-arrivals': { title: 'New arrivals', description: `Just in for the season at ${BRAND.name}.` },
  'best-sellers': { title: 'Best sellers', description: 'The pieces our customers return to again and again.' },
};

export const SORT_OPTIONS = [
  { value: 'featured', label: 'Featured' },
  { value: 'newest', label: 'Newest' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'popular', label: 'Popularity' },
];

export const PRICE_PRESETS = [
  { id: 'under-2000', label: 'Under ₹2,000', min: null, max: 1999 },
  { id: '2000-5000', label: '₹2,000 to ₹5,000', min: 2000, max: 5000 },
  { id: '5000-10000', label: '₹5,000 to ₹10,000', min: 5000, max: 10000 },
  { id: 'over-10000', label: 'Above ₹10,000', min: 10000, max: null },
];

export const SIZE_ORDER = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '26', '28', '30', '32', '34', '36', '38'];

export const AVAILABILITY_OPTIONS = [
  { value: 'in-stock', label: 'In stock' },
  { value: 'out-of-stock', label: 'Out of stock' },
];

export const categoryLabel = (slug) =>
  CATEGORY_LABELS[slug] ?? slug.charAt(0).toUpperCase() + slug.slice(1).replace(/-/g, ' ');
