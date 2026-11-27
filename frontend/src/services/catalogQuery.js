import {
  AVAILABILITY_OPTIONS,
  SIZE_ORDER,
  SORT_OPTIONS,
  categoryLabel,
} from '../data/listingContent';

/**
 * Pure functions for scoping, searching, filtering and sorting the catalogue.
 * No React in here, so the same logic can later be mirrored by the API.
 */

const SORT_VALUES = SORT_OPTIONS.map((option) => option.value);

/* ---------- URL <-> filters ---------- */

const toNumber = (value) => {
  if (value === null || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : null;
};

export function parseFilters(params) {
  const sort = params.get('sort');
  return {
    q: (params.get('q') ?? '').trim(),
    categories: params.getAll('category'),
    sizes: params.getAll('size'),
    colours: params.getAll('colour'),
    availability: params.getAll('availability'),
    minPrice: toNumber(params.get('minPrice')),
    maxPrice: toNumber(params.get('maxPrice')),
    collection: params.get('collection') ?? '',
    sort: SORT_VALUES.includes(sort) ? sort : 'featured',
  };
}

/** Applies { key: value | value[] | null } changes to URLSearchParams (returns a new copy). */
export function applyParamChanges(params, changes) {
  const next = new URLSearchParams(params);
  Object.entries(changes).forEach(([key, value]) => {
    next.delete(key);
    if (Array.isArray(value)) value.forEach((item) => next.append(key, item));
    else if (value !== null && value !== undefined && value !== '') next.set(key, String(value));
  });
  return next;
}

export const countActiveFilters = (filters) =>
  filters.categories.length +
  filters.sizes.length +
  filters.colours.length +
  filters.availability.length +
  (filters.minPrice !== null || filters.maxPrice !== null ? 1 : 0) +
  (filters.collection ? 1 : 0);

/* ---------- Route scope ---------- */

/** Products that belong on /shop/:section[/:category]. */
export function scopeProducts(products, section, category) {
  if (!section) return products;

  if (section === 'accessories') {
    const accessories = products.filter((product) => product.section === 'accessories');
    return category ? accessories.filter((product) => product.category === category) : accessories;
  }

  const ownClothing = products.filter((product) => product.section === section);
  const ownAccessories = products.filter(
    (product) => product.section === 'accessories' && product.audience.includes(section),
  );

  if (!category) return [...ownClothing, ...ownAccessories];
  if (category === 'clothing') return ownClothing;
  if (category === 'accessories') return ownAccessories;
  return ownClothing.filter((product) => product.category === category);
}

/* ---------- Search ---------- */

const normalise = (text) => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

const haystack = (product) =>
  normalise(
    [
      product.name,
      categoryLabel(product.category),
      product.category.replace(/-/g, ' '),
      product.section,
      ...product.audience,
      product.description,
      ...product.keywords,
      ...product.colors.map((colour) => colour.name),
      ...product.collections,
    ].join(' '),
  );

const tokenMatches = (text, token) => {
  if (text.includes(token)) return true;
  // Tolerate simple plurals: "shirts" matches "shirt", "dress" matches "dresses"
  if (token.endsWith('es') && text.includes(token.slice(0, -2))) return true;
  if (token.endsWith('s') && text.includes(token.slice(0, -1))) return true;
  return false;
};

export function searchProducts(products, query) {
  const tokens = normalise(query).split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return products;
  return products.filter((product) => {
    const text = haystack(product);
    return tokens.every((token) => tokenMatches(text, token));
  });
}

/* ---------- Filters ---------- */

const matchers = {
  categories: (product, values) => values.includes(product.category),
  sizes: (product, values) => product.sizes.some((size) => values.includes(size)),
  colours: (product, values) => product.colors.some((colour) => values.includes(colour.family)),
  availability: (product, values) =>
    values.some((value) => (value === 'in-stock' ? product.stock > 0 : product.stock <= 0)),
};

const inPriceRange = (product, min, max) =>
  (min === null || product.price >= min) && (max === null || product.price <= max);

const inCollection = (product, collection) => {
  if (!collection) return true;
  if (collection === 'new-arrivals') return product.isNew;
  if (collection === 'best-sellers') return product.isBestSeller;
  return product.collections.includes(collection);
};

/** `skip` names one facet to ignore, used to compute that facet's own option counts. */
export function filterProducts(products, filters, skip = null) {
  return products.filter((product) => {
    if (!inCollection(product, filters.collection)) return false;
    if (skip !== 'price' && !inPriceRange(product, filters.minPrice, filters.maxPrice)) return false;
    return Object.keys(matchers).every((key) => {
      if (key === skip) return true;
      const values = filters[key];
      return values.length === 0 || matchers[key](product, values);
    });
  });
}

/* ---------- Sorting ---------- */

const sorters = {
  featured: (a, b) => a.featuredRank - b.featuredRank,
  newest: (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
  'price-asc': (a, b) => a.price - b.price,
  'price-desc': (a, b) => b.price - a.price,
  popular: (a, b) => b.popularity - a.popularity,
};

export const sortProducts = (products, sort) => [...products].sort(sorters[sort] ?? sorters.featured);

/* ---------- Facet options (for the filter panel) ---------- */

const countBy = (products, getValues) => {
  const counts = new Map();
  products.forEach((product) =>
    new Set(getValues(product)).forEach((value) => counts.set(value, (counts.get(value) ?? 0) + 1)),
  );
  return counts;
};

const sizeRank = (size) => {
  const index = SIZE_ORDER.indexOf(size);
  return index === -1 ? SIZE_ORDER.length : index;
};

/**
 * Builds the option lists shown in the filter panel from the products in scope.
 * Counts reflect all other active filters. Sizes come only from the scoped
 * products, so categories without sizes (watches, bags...) show no size filter.
 */
export function buildFacets(scoped, filters) {
  const searchedBase = filterProducts(scoped, filters, 'categories');
  const categoryCounts = countBy(searchedBase, (product) => [product.category]);

  const sizeCounts = countBy(filterProducts(scoped, filters, 'sizes'), (product) => product.sizes);
  const allSizes = [...new Set(scoped.flatMap((product) => product.sizes))].sort(
    (a, b) => sizeRank(a) - sizeRank(b),
  );

  const colourCounts = countBy(filterProducts(scoped, filters, 'colours'), (product) =>
    product.colors.map((colour) => colour.family),
  );
  const swatches = new Map();
  scoped.forEach((product) => product.colors.forEach((colour) => swatches.set(colour.family, colour.hex)));

  const availabilityBase = filterProducts(scoped, filters, 'availability');

  return {
    categories: [...new Set(scoped.map((product) => product.category))]
      .map((value) => ({ value, label: categoryLabel(value), count: categoryCounts.get(value) ?? 0 }))
      .sort((a, b) => a.label.localeCompare(b.label)),
    sizes: allSizes.map((value) => ({ value, label: value, count: sizeCounts.get(value) ?? 0 })),
    colours: [...swatches.keys()]
      .sort()
      .map((value) => ({ value, label: value, hex: swatches.get(value), count: colourCounts.get(value) ?? 0 })),
    availability: AVAILABILITY_OPTIONS.map((option) => ({
      ...option,
      count: availabilityBase.filter((product) =>
        option.value === 'in-stock' ? product.stock > 0 : product.stock <= 0,
      ).length,
    })),
    priceBounds: scoped.length
      ? {
          min: Math.min(...scoped.map((product) => product.price)),
          max: Math.max(...scoped.map((product) => product.price)),
        }
      : { min: 0, max: 0 },
  };
}
