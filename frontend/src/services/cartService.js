import { BRAND } from '../config/brand';

/**
 * Cart rules and persistence. Pure helpers (no React) so the same rules can be
 * mirrored by the Flask backend in Phase 7, where totals are recalculated server-side.
 */

export const CART_STORAGE_KEY = 'beeva.cart.v1';
export const NO_SIZE = 'One Size';

export const lineKey = (productId, size, colourName) => `${productId}:${size}:${colourName}`;

/** Sizes a shopper chooses from. Products without sizes use "One Size". */
export const getSizes = (product) => (product.sizes.length > 0 ? product.sizes : [NO_SIZE]);

export const getVariant = (product, size, colourName) =>
  product.variants.find((variant) => variant.size === size && variant.colour === colourName) ?? null;

export const getVariantStock = (product, size, colourName) => getVariant(product, size, colourName)?.stock ?? 0;

/** Most units of one variant a single cart line may hold: stock, capped by the store limit. */
export const maxQuantityFor = (stock) => Math.max(0, Math.min(stock, BRAND.cart.maxQuantityPerItem));

/** Stock summed across the colours (or sizes) that match the given partial selection. */
export function getAvailableStock(product, { size = null, colour = null } = {}) {
  return product.variants
    .filter((variant) => (size === null || variant.size === size) && (colour === null || variant.colour === colour))
    .reduce((total, variant) => total + variant.stock, 0);
}

/** If the shopper has nothing to choose (one size, one colour, in stock), returns that variant. */
export function getOnlyVariant(product) {
  const sizes = getSizes(product);
  if (sizes.length !== 1 || product.colors.length !== 1) return null;
  const variant = getVariant(product, sizes[0], product.colors[0].name);
  return variant && variant.stock > 0 ? variant : null;
}

/** Snapshot of a product variant stored on a cart line. */
export function buildCartItem(product, variant) {
  const colour = product.colors.find((item) => item.name === variant.colour);
  return {
    key: lineKey(product.id, variant.size, variant.colour),
    productId: product.id,
    variantId: variant.id,
    slug: product.slug,
    name: product.name,
    section: product.section,
    category: product.category,
    image: product.image,
    size: variant.size,
    colour: { name: variant.colour, hex: colour?.hex ?? '#cccccc' },
    unitPrice: product.price,
    originalPrice: product.originalPrice,
    maxQty: maxQuantityFor(variant.stock),
  };
}

/** Delivery is free when the subtotal is above the threshold (₹1,999 by default). */
export const deliveryChargeFor = (subtotal) =>
  subtotal === 0 || subtotal > BRAND.shipping.freeShippingThreshold ? 0 : BRAND.shipping.deliveryCharge;

export function calculateTotals(items) {
  const active = items.filter((item) => !item.unavailable);
  const subtotal = active.reduce((total, item) => total + item.unitPrice * item.quantity, 0);
  const delivery = deliveryChargeFor(subtotal);
  return {
    itemCount: active.reduce((total, item) => total + item.quantity, 0),
    subtotal,
    delivery,
    total: subtotal + delivery,
    amountToFreeDelivery:
      subtotal > 0 && delivery > 0 ? BRAND.shipping.freeShippingThreshold - subtotal + 1 : 0,
  };
}

/* ---------- Persistence (Local Storage) ---------- */

const isValidItem = (item) =>
  item &&
  typeof item.key === 'string' &&
  Number.isInteger(item.productId) &&
  typeof item.name === 'string' &&
  typeof item.size === 'string' &&
  typeof item.colour?.name === 'string' &&
  typeof item.unitPrice === 'number' &&
  item.unitPrice > 0 &&
  Number.isInteger(item.quantity) &&
  item.quantity >= 1 &&
  typeof item.maxQty === 'number';

export function loadCart() {
  if (typeof window === 'undefined') return [];
  try {
    const parsed = JSON.parse(window.localStorage.getItem(CART_STORAGE_KEY) ?? '[]');
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(isValidItem)
      .map((item) => ({ ...item, quantity: Math.min(item.quantity, Math.max(item.maxQty, 1)) }));
  } catch {
    return [];
  }
}

export function saveCart(items) {
  try {
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Storage may be full or blocked (private mode). The cart still works for this visit.
  }
}
