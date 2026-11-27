import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { applyParamChanges, parseFilters } from '../services/catalogQuery';

const FILTER_KEYS = ['category', 'size', 'colour', 'availability', 'minPrice', 'maxPrice', 'collection'];

/**
 * Keeps listing filters, search and sort in the URL query string, so every
 * view is shareable and the browser back button works.
 */
export default function useProductFilters() {
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = useMemo(() => parseFilters(searchParams), [searchParams]);

  const update = useCallback(
    (changes) => setSearchParams((previous) => applyParamChanges(previous, changes), { replace: true }),
    [setSearchParams],
  );

  /** Adds or removes `value` from a multi-value filter such as sizes. */
  const toggle = useCallback(
    (key, value) => {
      const current = searchParams.getAll(key);
      update({ [key]: current.includes(value) ? current.filter((item) => item !== value) : [...current, value] });
    },
    [searchParams, update],
  );

  const setPrice = useCallback((min, max) => update({ minPrice: min, maxPrice: max }), [update]);
  const setSort = useCallback((sort) => update({ sort: sort === 'featured' ? null : sort }), [update]);
  const setQuery = useCallback((q) => update({ q: q.trim() }), [update]);

  /** Clears every filter but keeps the search term and sort order. */
  const clearFilters = useCallback(
    () => update(Object.fromEntries(FILTER_KEYS.map((key) => [key, null]))),
    [update],
  );

  return { filters, update, toggle, setPrice, setSort, setQuery, clearFilters };
}
