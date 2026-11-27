/**
 * Image registry: every photograph on the site is referenced by key here.
 *
 * Images are free-to-use Unsplash photos served from its CDN (Unsplash
 * License: free for commercial use, no attribution required).
 *
 * To swap in your own photography later:
 *   1. Put the file in  frontend/public/images/  (for example hero-women.jpg)
 *   2. Add  local: '/images/hero-women.jpg'  to that entry below.
 * Nothing else in the project needs to change.
 *
 * An entry with no `id` and no `local` renders a tidy typographic
 * placeholder instead of a photo.
 */

const CDN = 'https://images.unsplash.com';
const DEFAULT_WIDTHS = [480, 800, 1200];

const IMAGES = {
  // Hero
    'hero-men': {
    local: '/images/hero-men-new.jpg',
    alt: 'Premium menswear fashion collection',
  },

  'hero-women': {
    local: '/images/hero-women-new1.jpg',
    alt: 'Premium womenswear fashion collection',
  },
  // Shop by category
  'category-men': { id: '1772678595035-4ff18bac6d93', alt: 'Man in a checkered suit leaning against a wall' },
  'category-women': { id: '1562151270-c7d22ceb586a', alt: 'Woman in a yellow long-sleeved dress against the sky' },
  'category-accessories': { id: '1705909237050-7a7625b47fac', alt: 'Black leather bag on a yellow background' },

  // Promotional banner
  'promo-winter': { id: '1596993100471-c3905dafa78e', alt: 'Man in a black and yellow jacket and sunglasses' },

  // Occasion collections
  'occasion-wedding': { id: '1667284152861-36e03571486a', alt: 'Man wearing a suit and tie' },
  'occasion-party': { id: '1779912217721-a3cc453ae9d6', alt: 'Woman in black satin' },
  'occasion-vacation': { id: '1562151270-c7d22ceb586a', alt: 'Woman in a yellow dress against the sky' },
  'occasion-everyday': { id: '1559582798-678dfc71ccd8', alt: 'Man walking on a road holding a bag' },

  // Accessories
  'accessory-watches': { id: '1576053139778-7e32f2ae3cfd', alt: 'White and gold analog watch with a milanese band' },
  'accessory-bags': { id: '1506169894395-36397e4aaee4', alt: 'Brown leather bag beside sunglasses and shoes' },
  'accessory-wallets': {
  local: '/images/products/slim-wallet.jpg',
  alt: 'Leather wallets',
},
  'accessory-belts': { id: '1624222247344-550fb60583dc', alt: 'Brown leather belt with a silver buckle' },
  'accessory-sunglasses': { id: '1612902457652-33aff0a641fa', alt: 'Black framed sunglasses' },
  'accessory-jewellery': { id: '1606760227091-3dd870d97f1d', alt: 'Gold and silver necklaces, earrings and rings' },

  // Products
  'product-suede-jacket': { id: '1776843370483-4f793bc14739', alt: 'Man wearing a suede jacket, white shirt and jeans' },
  'product-mono-shirt': { id: '1574015974293-817f0ebebb74', alt: 'Woman in a long-sleeved shirt, black and white' },
  'product-oxford-shirt': { id: '1552252059-9d77e4059ad1', alt: 'Man in a white dress shirt and blue jeans' },
  'product-suit-set': { id: '1760320483828-38877a11549b', alt: 'Woman in a suit seated on a chair' },
  'product-black-blazer': { id: '1618886614638-80e3c103d31a', alt: 'Man in a black suit jacket and trousers' },
  'product-print-dress': { id: '1766193232481-949baaf0e0a3', alt: 'Woman in a patterned dress' },
  'product-polo': { id: '1537261131936-3cdff36a1ac9', alt: 'Man in a white polo shirt and red sneakers' },
  'product-red-blazer': { id: '1580478491436-fd6a937acc9e', alt: 'Woman in a red blazer on stairs' },
  'product-crimson-set': { id: '1662532577856-e8ee8b138a8b', alt: 'Woman in a red outfit' },
  'product-puffer': { id: '1552168212-9ceb61083ba0', alt: 'Man in a puffer jacket near a red gate' },
  'product-crossbody': { id: '1559563458-527698bf5295', alt: 'Grey leather crossbody bag' },
  'product-watch': { id: '1576053139778-7e32f2ae3cfd', alt: 'White and gold analog watch' },
  // Catalogue (Phase 3)
  'product-trousers': { id: '1613915617430-8ab0fd7c6baf', alt: 'Person in a tailored blazer and trousers' },
  'product-navy-suit': { id: '1667284152861-36e03571486a', alt: 'Man wearing a suit and tie' },
  'product-checked-suit': { id: '1772678595035-4ff18bac6d93', alt: 'Man in a checkered suit' },
  'product-bomber': { id: '1596993100471-c3905dafa78e', alt: 'Man in a black and yellow jacket and sunglasses' },
  'product-overshirt': { id: '1559582798-678dfc71ccd8', alt: 'Man walking on a road holding a bag' },
  'product-floral-shirt': { id: '1622780432053-767528938f34', alt: 'Black, white and orange floral button-up shirt' },
  'product-blue-kurta': { id: '1770359993283-a2c2f386584e', alt: 'Man in a blue kurta and pants' },
  'product-grey-tunic': { id: '1785613590746-f57d638c7d38', alt: 'Young man in a grey tunic' },
  'product-mustard-shirt': { id: '1701365676249-9d7ab5022dec', alt: 'Man in a yellow shirt' },
  'product-black-tee': { id: '1624970415682-3f99fae61a94', alt: 'Man in a black crew neck shirt' },
  'product-green-shirt': { id: '1727835523545-70ee992b5763', alt: 'Man in a green shirt next to a tree' },
  'product-men-jeans': {
  local: '/images/products/straight-fit-jeans.png',
  alt: 'Straight-fit indigo jeans',
},


  'product-yellow-dress': { id: '1562151270-c7d22ceb586a', alt: 'Woman in a yellow long-sleeved dress' },
  'product-satin-set': { id: '1779912217721-a3cc453ae9d6', alt: 'Woman in black satin' },
  'product-ivory-ethnic': { id: '1667665970124-2273c6ef3489', alt: 'Woman in a white dress' },
  'product-festive-dress': { id: '1667665970118-f55705003914', alt: 'Woman in a dress on a bridge' },
  'product-kurti-a': {
  local: '/images/products/kurti.jpg',
  alt: 'Embroidered cotton kurti',
},
  'product-kurti-b': { id: '1655288828238-21d86ec971c3', alt: 'Woman posing for a picture' },
  'product-women-jeans': {
  local: '/images/products/high-rise-jeans.jpg',
  alt: 'High-rise straight jeans',
},
  'product-saree-a': {
  local: '/images/products/banarasi-saree.jpg',
  alt: 'Banarasi silk saree',
},
'product-saree-b': {
  local: '/images/products/handloom-saree.jpg',
  alt: 'Cotton handloom saree',
},
  'product-black-tote': { id: '1705909237050-7a7625b47fac', alt: 'Black leather bag' },
  'product-brown-bag': { id: '1506169894395-36397e4aaee4', alt: 'Brown leather bag' },
  'product-brown-belt': { id: '1624222247344-550fb60583dc', alt: 'Brown leather belt with a silver buckle' },
  'product-black-belt': { id: '1664286074176-5206ee5dc878', alt: 'Leather belt on a black surface' },
  'product-sunglasses-a': { id: '1612902457652-33aff0a641fa', alt: 'Black framed sunglasses' },
  'product-sunglasses-b': { id: '1666723043169-22e29545675c', alt: 'Pair of sunglasses on a table' },
  'product-jewellery-set': { id: '1606760227091-3dd870d97f1d', alt: 'Gold and silver jewellery collection' },
  'product-necklace': { id: '1611652022419-a9419f74343d', alt: 'Silver necklace' },
  'product-rings': { id: '1723802205505-2f88b2227718', alt: 'Rings on a table' },
  'product-pendant': {
  local: '/images/products/pendant-necklace.jpg',
  alt: 'Silver necklace with a pendant',
},
  'product-wallet-a': {
  local: '/images/products/slim-wallet.jpg',
  alt: 'Slim leather wallet',
},
'product-wallet-b': {
  local: '/images/products/zip-clutch.jpg',
  alt: 'Zip clutch wallet',
},
};

const buildUrl = (id, width) => `${CDN}/photo-${id}?auto=format&fit=crop&w=${width}&q=80`;

/** Returns { src, srcSet, alt } for a registry key. src is null when no photo exists. */
export function getImage(key, widths = DEFAULT_WIDTHS) {
  const entry = IMAGES[key];
  if (!entry) return { src: null, srcSet: undefined, alt: '' };
  if (entry.local) return { src: entry.local, srcSet: undefined, alt: entry.alt };
  if (!entry.id) return { src: null, srcSet: undefined, alt: entry.alt };

  const middle = widths[Math.floor(widths.length / 2)];
  return {
    src: buildUrl(entry.id, middle),
    srcSet: widths.map((width) => `${buildUrl(entry.id, width)} ${width}w`).join(', '),
    alt: entry.alt,
  };
}
