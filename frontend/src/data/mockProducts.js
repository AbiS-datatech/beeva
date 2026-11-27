import { getImage } from '../config/images';

/**
 * Sample catalogue used until the Flask API is connected (Phase 5).
 * Field names mirror the planned API response so components do not change
 * when the data source does. Prices are in INR.
 *
 * Products with an imageKey that has no photo (jeans, sarees, wallets) show a
 * tidy typographic placeholder; add a photo in config/images.js to replace it.
 */

// Colour name -> swatch and filter family
const COLOURS = {
  Black: ['#1b1917', 'Black'], White: ['#f4f1ec', 'White'], Ivory: ['#efe6d4', 'White'],
  Charcoal: ['#3b3835', 'Grey'], Grey: ['#8a8680', 'Grey'], Navy: ['#1f2d4a', 'Blue'],
  Blue: ['#3f6fa3', 'Blue'], Indigo: ['#2e3f66', 'Blue'], Olive: ['#6b6b4a', 'Green'],
  Green: ['#4a6b52', 'Green'], Tan: ['#b08a5e', 'Brown'], Brown: ['#6b4a35', 'Brown'],
  Beige: ['#d8c8ae', 'Beige'], Red: ['#a3382f', 'Red'], Crimson: ['#8f2a2f', 'Red'],
  Mustard: ['#c49a2c', 'Yellow'], Gold: ['#b8975a', 'Gold'], Silver: ['#b9b9b9', 'Silver'],
  Printed: ['#c9a98b', 'Multi'], Rose: ['#c98f8f', 'Pink'],
};

const BASE_DATE = Date.UTC(2026, 10, 20);
const daysAgo = (days) => new Date(BASE_DATE - days * 86400000).toISOString();

const slugify = (text) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/**
 * Deterministic sample stock for each size + colour variant (some are sold out,
 * some are low) so stock rules can be demonstrated. Stock is tracked per
 * variant, as in Architecture v2. Products without sizes use the size "One Size".
 */
const NO_SIZE = 'One Size';
const buildVariants = (id, sizes, colourNames, soldOut) => {
  const variants = [];
  (sizes.length ? sizes : [NO_SIZE]).forEach((size) =>
    colourNames.forEach((colour) => {
      const index = variants.length;
      const stock = soldOut ? 0 : (id * 3 + index * 5) % 9 === 0 ? 0 : 2 + ((id + index * 2) % 9);
      variants.push({ size, colour, stock });
    }),
  );
  if (!soldOut && variants.every((variant) => variant.stock === 0)) variants[0].stock = 6;
  return variants;
};

const TOPS_M = ['S', 'M', 'L', 'XL'];
const TOPS_W = ['XS', 'S', 'M', 'L', 'XL'];
const WAIST_M = ['30', '32', '34', '36'];
const WAIST_W = ['26', '28', '30', '32'];
const BELT = ['32', '34', '36', '38'];

/**
 * p(id, name, section, category, price, originalPrice, imageKey, options)
 * options: sizes, colours[], stock, daysOld, popularity, collections[],
 *          keywords[], description, isNew, isBestSeller, audience[]
 */
const p = (id, name, section, category, price, originalPrice, imageKey, o = {}) => {
  const variants = buildVariants(id, o.sizes ?? [], o.colours ?? [], o.stock === 0);
  return {
  id,
  slug: slugify(name),
  name,
  section,
  category,
  audience: o.audience ?? (section === 'accessories' ? ['men', 'women'] : [section]),
  price,
  originalPrice,
  description: o.description ?? '',
  sizes: o.sizes ?? [],
  colors: (o.colours ?? []).map((name) => ({ name, hex: COLOURS[name][0], family: COLOURS[name][1] })),
  variants,
  stock: variants.reduce((total, variant) => total + variant.stock, 0),
  isNew: o.isNew ?? false,
  isBestSeller: o.isBestSeller ?? false,
  createdAt: daysAgo(o.daysOld ?? 60),
  popularity: o.popularity ?? 50,
  featuredRank: id,
  collections: o.collections ?? [],
  keywords: o.keywords ?? [],
  image: getImage(imageKey, [320, 480, 720]),
  };
};

export const MOCK_PRODUCTS = [
  // ----- Men -----
  p(1, 'Suede Trucker Jacket', 'men', 'jackets', 7499, null, 'product-suede-jacket', {
    sizes: TOPS_M, colours: ['Tan'], isNew: true, daysOld: 2, popularity: 82, collections: ['everyday'],
    keywords: ['outerwear', 'leather', 'coat'], description: 'A softly structured trucker jacket in brushed suede with a relaxed, layerable fit.',
  }),
  p(3, 'Crisp Oxford Shirt', 'men', 'shirts', 2299, null, 'product-oxford-shirt', {
    sizes: TOPS_M, colours: ['White', 'Blue'], isNew: true, daysOld: 4, popularity: 88, collections: ['everyday', 'wedding'],
    keywords: ['formal', 'office', 'cotton'], description: 'A wardrobe staple in breathable cotton oxford with a clean, button-down collar.',
  }),
  p(5, 'Black Tailored Blazer', 'men', 'jackets', 8999, null, 'product-black-blazer', {
    sizes: TOPS_M, colours: ['Black'], isNew: true, daysOld: 6, popularity: 76, stock: 0, collections: ['wedding', 'party'],
    keywords: ['suit', 'formal', 'blazer'], description: 'Sharp, half-lined tailoring in a wool blend that moves from boardroom to evening.',
  }),
  p(7, 'Classic Piqué Polo', 'men', 't-shirts', 1799, 2199, 'product-polo', {
    sizes: TOPS_M, colours: ['White', 'Navy', 'Olive'], isNew: true, daysOld: 8, popularity: 79, collections: ['vacation', 'everyday'],
    keywords: ['polo', 'tee', 'casual'], description: 'A soft cotton piqué polo with a tailored collar and a comfortable, easy shape.',
  }),
  p(10, 'Quilted Puffer Jacket', 'men', 'jackets', 5999, 7499, 'product-puffer', {
    sizes: TOPS_M, colours: ['Olive', 'Black'], isBestSeller: true, popularity: 98, daysOld: 40, collections: ['vacation'],
    keywords: ['winter', 'outerwear', 'warm', 'padded'], description: 'Lightweight quilted warmth with a packable feel, made for cold mornings and travel.',
  }),
  p(13, 'Tailored Pleated Trousers', 'men', 'trousers', 3299, null, 'product-trousers', {
    sizes: WAIST_M, colours: ['Charcoal', 'Beige'], daysOld: 15, popularity: 64, collections: ['everyday', 'wedding'],
    keywords: ['formal', 'pants', 'office'], description: 'Single-pleat trousers with a tapered leg and a clean drape that holds its line all day.',
  }),
  p(14, 'Navy Occasion Suit', 'men', 'jackets', 12999, null, 'product-navy-suit', {
    sizes: TOPS_M, colours: ['Navy'], daysOld: 30, popularity: 58, stock: 0, collections: ['wedding'],
    keywords: ['suit', 'formal', 'groom', 'blazer'], description: 'A slim-cut two-piece in fine wool, tailored for weddings and occasions that matter.',
  }),
  p(15, 'Checked Suit Jacket', 'men', 'jackets', 10999, 13499, 'product-checked-suit', {
    sizes: TOPS_M, colours: ['Grey'], daysOld: 22, popularity: 55, collections: ['party', 'wedding'],
    keywords: ['blazer', 'formal', 'check', 'suit'], description: 'A confident checked jacket in a textured wool blend, cut close and finished by hand.',
  }),
  p(16, 'Varsity Bomber Jacket', 'men', 'jackets', 4999, null, 'product-bomber', {
    sizes: TOPS_M, colours: ['Black', 'Mustard'], daysOld: 18, popularity: 71, collections: ['party', 'everyday'],
    keywords: ['bomber', 'street', 'outerwear'], description: 'A contrast-trim bomber with ribbed cuffs and a smooth, lightweight shell.',
  }),
  p(17, 'Everyday Overshirt', 'men', 'shirts', 2799, null, 'product-overshirt', {
    sizes: TOPS_M, colours: ['Olive', 'Tan'], daysOld: 26, popularity: 60, collections: ['everyday'],
    keywords: ['casual', 'layer', 'shacket'], description: 'A roomy overshirt in heavy cotton twill that works as a shirt or a light jacket.',
  }),
  p(18, 'Floral Resort Shirt', 'men', 'shirts', 2499, 2999, 'product-floral-shirt', {
    sizes: TOPS_M, colours: ['Printed'], daysOld: 35, popularity: 66, collections: ['vacation', 'party'],
    keywords: ['print', 'holiday', 'summer', 'casual'], description: 'A relaxed camp-collar shirt in a bold floral print, made for holidays and evenings out.',
  }),
  p(19, 'Indigo Kurta Set', 'men', 'traditional-wear', 3999, null, 'product-blue-kurta', {
    sizes: [...TOPS_M, 'XXL'], colours: ['Blue'], daysOld: 12, popularity: 84, collections: ['wedding', 'everyday'],
    keywords: ['kurta', 'ethnic', 'festive', 'pajama'], description: 'A cotton kurta and trouser set with a clean placket and a comfortable, straight fit.',
  }),
  p(20, 'Grey Linen Tunic Kurta', 'men', 'traditional-wear', 2999, 3499, 'product-grey-tunic', {
    sizes: [...TOPS_M, 'XXL'], colours: ['Grey'], daysOld: 28, popularity: 61, collections: ['everyday', 'vacation'],
    keywords: ['kurta', 'tunic', 'ethnic', 'linen'], description: 'A breathable linen-blend tunic with a mandarin collar for warm days and easy occasions.',
  }),
  p(21, 'Mustard Cotton Shirt', 'men', 'shirts', 2399, null, 'product-mustard-shirt', {
    sizes: TOPS_M, colours: ['Mustard'], daysOld: 20, popularity: 57, collections: ['everyday'],
    keywords: ['casual', 'yellow', 'cotton'], description: 'A relaxed everyday shirt in soft washed cotton with a warm mustard tone.',
  }),
  p(22, 'Essential Crew Neck Tee', 'men', 't-shirts', 999, null, 'product-black-tee', {
    sizes: TOPS_M, colours: ['Black', 'White', 'Grey'], daysOld: 45, popularity: 92, stock: 0, collections: ['everyday'],
    keywords: ['t-shirt', 'tee', 'basic', 'cotton'], description: 'The everyday tee: heavyweight cotton jersey, a clean neckline and a fit that stays put.',
  }),
  p(23, 'Olive Cotton Shirt', 'men', 'shirts', 2199, null, 'product-green-shirt', {
    sizes: TOPS_M, colours: ['Olive'], daysOld: 33, popularity: 52, collections: ['everyday', 'vacation'],
    keywords: ['green', 'casual', 'cotton'], description: 'A soft, garment-washed shirt in a muted olive that pairs easily with neutrals.',
  }),
  p(24, 'Straight-Fit Indigo Jeans', 'men', 'jeans', 2999, 3799, 'product-men-jeans', {
    sizes: WAIST_M, colours: ['Indigo', 'Black'], daysOld: 50, popularity: 90, collections: ['everyday'],
    keywords: ['denim', 'pants', 'trousers'], description: 'Mid-rise straight jeans in stretch denim with a clean, classic leg.',
  }),

  // ----- Women -----
  p(2, 'Monochrome Poplin Shirt', 'women', 'tops', 2199, 2799, 'product-mono-shirt', {
    sizes: TOPS_W, colours: ['Black', 'White'], isNew: true, daysOld: 3, popularity: 77, collections: ['everyday'],
    keywords: ['shirt', 'blouse', 'office', 'cotton'], description: 'A crisp poplin shirt with a relaxed shoulder and a longer back hem.',
  }),
  p(4, 'Tailored Suit Set', 'women', 'clothing', 7999, 9999, 'product-suit-set', {
    sizes: TOPS_W, colours: ['Charcoal'], isNew: true, daysOld: 5, popularity: 74, collections: ['party', 'wedding'],
    keywords: ['blazer', 'co-ord', 'formal', 'trouser suit'], description: 'A matching blazer and trouser set cut with a sharp shoulder and a fluid leg.',
  }),
  p(6, 'Printed Day Dress', 'women', 'dresses', 3499, null, 'product-print-dress', {
    sizes: TOPS_W, colours: ['Printed'], isNew: true, daysOld: 7, popularity: 70, collections: ['vacation', 'everyday'],
    keywords: ['dress', 'summer', 'floral'], description: 'A light, flowing dress in a soft print with an easy waist and a swishy hem.',
  }),
  p(8, 'Red Tailored Blazer', 'women', 'clothing', 5999, null, 'product-red-blazer', {
    sizes: TOPS_W, colours: ['Red'], isNew: true, daysOld: 9, popularity: 85, collections: ['party'],
    keywords: ['blazer', 'jacket', 'formal', 'statement'], description: 'A statement blazer in a rich red with a single-button front and structured shoulders.',
  }),
  p(9, 'Crimson Co-ord Set', 'women', 'co-ord-sets', 5499, 6999, 'product-crimson-set', {
    sizes: TOPS_W, colours: ['Crimson'], isBestSeller: true, popularity: 100, daysOld: 38, collections: ['party', 'wedding'],
    keywords: ['co-ord', 'set', 'matching', 'red'], description: 'A matching top and trouser set in a deep crimson that looks polished with very little effort.',
  }),
  p(25, 'Sunshine Maxi Dress', 'women', 'dresses', 4299, null, 'product-yellow-dress', {
    sizes: TOPS_W, colours: ['Mustard'], daysOld: 14, popularity: 81, collections: ['vacation', 'party'],
    keywords: ['dress', 'maxi', 'yellow', 'summer'], description: 'A long-sleeved maxi dress in a warm sunshine tone with a softly gathered waist.',
  }),
  p(26, 'Satin Evening Set', 'women', 'co-ord-sets', 4799, 5999, 'product-satin-set', {
    sizes: TOPS_W, colours: ['Black'], daysOld: 19, popularity: 86, collections: ['party'],
    keywords: ['satin', 'evening', 'co-ord', 'night'], description: 'A fluid satin set with a luminous finish, made for evenings that run late.',
  }),
  p(27, 'Ivory Festive Dress', 'women', 'ethnic-wear', 4599, null, 'product-ivory-ethnic', {
    sizes: TOPS_W, colours: ['Ivory'], daysOld: 11, popularity: 83, collections: ['wedding'],
    keywords: ['ethnic', 'festive', 'traditional', 'white'], description: 'An ivory festive dress with delicate detailing, easy to dress up for celebrations.',
  }),
  p(28, 'Garden Festive Dress', 'women', 'ethnic-wear', 5199, 6499, 'product-festive-dress', {
    sizes: TOPS_W, colours: ['Rose'], daysOld: 24, popularity: 68, collections: ['wedding', 'party'],
    keywords: ['ethnic', 'festive', 'traditional', 'anarkali'], description: 'A flowing festive dress with a flattering fit-and-flare shape and a graceful fall.',
  }),
  p(29, 'Embroidered Cotton Kurti', 'women', 'kurtis', 1999, 2499, 'product-kurti-a', {
    sizes: TOPS_W, colours: ['Beige', 'Rose'], daysOld: 16, popularity: 87, collections: ['everyday', 'wedding'],
    keywords: ['kurti', 'kurta', 'ethnic', 'embroidery'], description: 'A soft cotton kurti with fine embroidery at the yoke and a comfortable straight cut.',
  }),
  p(30, 'Everyday Cotton Kurti', 'women', 'kurtis', 1599, null, 'product-kurti-b', {
    sizes: TOPS_W, colours: ['Blue', 'White'], daysOld: 42, popularity: 89, stock: 0, collections: ['everyday'],
    keywords: ['kurti', 'kurta', 'ethnic', 'casual'], description: 'A breathable cotton kurti built for everyday wear, easy to pair with leggings or trousers.',
  }),
  p(31, 'High-Rise Straight Jeans', 'women', 'jeans', 2799, 3499, 'product-women-jeans', {
    sizes: WAIST_W, colours: ['Indigo', 'Black'], daysOld: 55, popularity: 91, collections: ['everyday'],
    keywords: ['denim', 'pants', 'trousers'], description: 'High-rise jeans in a comfortable stretch denim with a clean straight leg.',
  }),
  p(32, 'Banarasi Silk Saree', 'women', 'sarees', 8999, 10999, 'product-saree-a', {
    colours: ['Crimson', 'Gold'], daysOld: 21, popularity: 78, collections: ['wedding'],
    keywords: ['saree', 'sari', 'silk', 'ethnic', 'bridal'], description: 'A woven silk saree with a rich zari border, made for weddings and festivals.',
  }),
  p(33, 'Cotton Handloom Saree', 'women', 'sarees', 3299, null, 'product-saree-b', {
    colours: ['Green', 'Beige'], daysOld: 48, popularity: 62, collections: ['everyday', 'wedding'],
    keywords: ['saree', 'sari', 'handloom', 'cotton', 'ethnic'], description: 'A lightweight handloom cotton saree with a soft drape, suited to daily wear.',
  }),

  // ----- Accessories -----
  p(11, 'Leather Crossbody Bag', 'accessories', 'bags', 3999, null, 'product-crossbody', {
    colours: ['Grey'], isBestSeller: true, popularity: 96, daysOld: 36, audience: ['women'],
    keywords: ['handbag', 'purse', 'leather', 'sling'], description: 'A compact crossbody in smooth leather with an adjustable strap and a secure zip.',
  }),
  p(12, 'Gold Milanese Watch', 'accessories', 'watches', 6999, 8499, 'product-watch', {
    colours: ['Gold'], isBestSeller: true, popularity: 94, daysOld: 44, audience: ['women'],
    keywords: ['analog', 'timepiece', 'milanese'], description: 'A slim analog watch with a polished case and a flexible milanese mesh band.',
  }),
  p(34, 'Structured Black Tote', 'accessories', 'bags', 5499, 6999, 'product-black-tote', {
    colours: ['Black'], daysOld: 10, popularity: 80, audience: ['women'], collections: ['everyday'],
    keywords: ['handbag', 'leather', 'work bag', 'tote'], description: 'A roomy structured tote in black leather with a magnetic closure and an inner pocket.',
  }),
  p(35, 'Brown Leather Weekender', 'accessories', 'bags', 6499, null, 'product-brown-bag', {
    colours: ['Brown'], daysOld: 29, popularity: 63, audience: ['men', 'women'], collections: ['vacation'],
    keywords: ['travel', 'duffel', 'leather', 'bag'], description: 'A generous leather weekender with sturdy handles for short trips and long weekends.',
  }),
  p(36, 'Classic Brown Leather Belt', 'accessories', 'belts', 1499, null, 'product-brown-belt', {
    sizes: BELT, colours: ['Brown'], daysOld: 41, popularity: 72, stock: 0, audience: ['men'],
    keywords: ['leather', 'buckle', 'formal'], description: 'A full-grain leather belt with a brushed silver buckle that suits denim and tailoring.',
  }),
  p(37, 'Matte Black Leather Belt', 'accessories', 'belts', 1699, 1999, 'product-black-belt', {
    sizes: BELT, colours: ['Black'], daysOld: 25, popularity: 69, audience: ['men'],
    keywords: ['leather', 'buckle', 'formal'], description: 'A slim matte black belt with a minimal buckle, made for formal and everyday wear.',
  }),
  p(38, 'Classic Black Sunglasses', 'accessories', 'sunglasses', 1499, null, 'product-sunglasses-a', {
    colours: ['Black'], daysOld: 17, popularity: 93, collections: ['vacation'],
    keywords: ['shades', 'eyewear', 'uv', 'glasses'], description: 'Timeless black-framed sunglasses with UV-protective lenses and a comfortable fit.',
  }),
  p(39, 'Tortoise Frame Sunglasses', 'accessories', 'sunglasses', 1799, 2199, 'product-sunglasses-b', {
    colours: ['Brown'], daysOld: 32, popularity: 65, audience: ['women'], collections: ['vacation'],
    keywords: ['shades', 'eyewear', 'uv', 'glasses'], description: 'Tortoise-pattern frames with gradient lenses, light enough to wear all day.',
  }),
  p(40, 'Gold and Silver Jewellery Set', 'accessories', 'jewellery', 3499, 4299, 'product-jewellery-set', {
    colours: ['Gold', 'Silver'], daysOld: 13, popularity: 88, audience: ['women'], collections: ['wedding', 'party'],
    keywords: ['necklace', 'earrings', 'rings', 'set'], description: 'A mixed-metal set of necklaces, earrings and rings to layer or wear singly.',
  }),
  p(41, 'Silver Chain Necklace', 'accessories', 'jewellery', 1299, null, 'product-necklace', {
    colours: ['Silver'], daysOld: 27, popularity: 75, audience: ['women'], collections: ['everyday'],
    keywords: ['necklace', 'chain', 'silver'], description: 'A fine silver chain with a delicate drop, simple enough for every day.',
  }),
  p(42, 'Stacking Ring Duo', 'accessories', 'jewellery', 999, null, 'product-rings', {
    colours: ['Gold'], daysOld: 52, popularity: 59, stock: 0, audience: ['women'],
    keywords: ['rings', 'stack', 'gold'], description: 'Two slim stacking rings with a polished finish, made to be worn together or apart.',
  }),
  p(43, 'Pendant Necklace', 'accessories', 'jewellery', 1899, 2299, 'product-pendant', {
    colours: ['Silver'], daysOld: 23, popularity: 67, audience: ['men', 'women'],
    keywords: ['necklace', 'chain', 'pendant', 'silver'], description: 'A silver chain with a sculpted pendant, equally at home layered or worn alone.',
  }),
  p(44, 'Slim Leather Wallet', 'accessories', 'wallets', 1599, null, 'product-wallet-a', {
    colours: ['Brown', 'Black'], daysOld: 31, popularity: 73, audience: ['men'],
    keywords: ['leather', 'card holder', 'billfold'], description: 'A slim bifold wallet in supple leather with six card slots and a full-length note pocket.',
  }),
  p(45, 'Zip Clutch Wallet', 'accessories', 'wallets', 1999, 2499, 'product-wallet-b', {
    colours: ['Tan', 'Black'], daysOld: 37, popularity: 68, audience: ['women'],
    keywords: ['leather', 'clutch', 'purse'], description: 'A zip-around wallet with room for cards, cash and a phone, in soft pebbled leather.',
  }),
];
