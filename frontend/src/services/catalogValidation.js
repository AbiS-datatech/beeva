import { CATEGORY_LABELS } from '../data/listingContent';

/**
 * Development-time sanity check for the sample catalogue. Logs a warning for
 * anything that could make a product misbehave on listing pages or in the cart.
 */
export function validateCatalogue(products) {
  const problems = [];
  const ids = new Set();
  const slugs = new Set();

  products.forEach((product) => {
    const label = `#${product.id} ${product.name}`;
    if (ids.has(product.id)) problems.push(`${label}: duplicate id`);
    if (slugs.has(product.slug)) problems.push(`${label}: duplicate slug`);
    ids.add(product.id);
    slugs.add(product.slug);

    if (!['men', 'women', 'accessories'].includes(product.section)) problems.push(`${label}: unknown section "${product.section}"`);
    if (!CATEGORY_LABELS[product.category]) problems.push(`${label}: unknown category "${product.category}"`);
    if (!(product.price > 0)) problems.push(`${label}: invalid price`);
    if (product.originalPrice !== null && product.originalPrice <= product.price) problems.push(`${label}: original price must exceed price`);
    if (!product.image) problems.push(`${label}: missing image object`);
    if (!product.variants?.length) problems.push(`${label}: no variants`);
    if (product.colors.length === 0) problems.push(`${label}: no colours`);
  });

  if (problems.length > 0) console.warn(`[catalogue] ${problems.length} problem(s):\n${problems.join('\n')}`);
  return problems;
}
