import { api, ApiError } from './apiClient';

/**
 * Product data from the Flask API (GET /api/products ...).
 * The storefront fetches the whole catalogue once and caches it briefly, so listing
 * pages can filter, sort and search instantly. The API also supports server-side
 * filtering, sorting and pagination (see README) for larger catalogues.
 */

const CACHE_MS = 60_000;
let cache = { at: 0, promise: null };

async function fetchAllProducts() {
  const products = [];
  let page = 1;
  let totalPages = 1;
  do {
    const { data, meta } = await api.page('/products', { perPage: 100, page });
    products.push(...data);
    totalPages = meta.totalPages;
    page += 1;
  } while (page <= totalPages);
  return products;
}

export function invalidateProductCache() {
  cache = { at: 0, promise: null };
}

export function getProducts() {
  if (!cache.promise || Date.now() - cache.at > CACHE_MS) {
    const promise = fetchAllProducts();
    cache = { at: Date.now(), promise };
    promise.catch(() => {
      if (cache.promise === promise) invalidateProductCache();
    });
  }
  return cache.promise;
}

export async function getProductBySlug(slug) {
  try {
    return await api.get(`/products/${encodeURIComponent(slug)}`);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

export async function getNewArrivals(limit = 8) {
  return (await getProducts())
    .filter((product) => product.isNew)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, limit);
}

export async function getBestSellers(limit = 4) {
  return (await getProducts())
    .filter((product) => product.isBestSeller)
    .sort((a, b) => b.popularity - a.popularity)
    .slice(0, limit);
}

/** Up to `limit` products from the same category, topped up from the same section. */
export async function getRelatedProducts(product, limit = 4) {
  const others = (await getProducts()).filter((item) => item.id !== product.id);
  const sameCategory = others.filter((item) => item.category === product.category && item.section === product.section);
  const sameSection = others.filter((item) => item.section === product.section && item.category !== product.category);
  return [...sameCategory, ...sameSection].slice(0, limit);
}
