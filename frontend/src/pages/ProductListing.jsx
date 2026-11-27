import { useMemo, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import useAsyncData from '../hooks/useAsyncData';
import useDocumentTitle from '../hooks/useDocumentTitle';
import useProductFilters from '../hooks/useProductFilters';
import { getProducts } from '../services/productService';
import {
  buildFacets,
  countActiveFilters,
  filterProducts,
  scopeProducts,
  searchProducts,
  sortProducts,
} from '../services/catalogQuery';
import { CATEGORY_DESCRIPTIONS, CATEGORY_LABELS, COLLECTIONS, SECTION_COPY, categoryLabel } from '../data/listingContent';
import Breadcrumbs from '../components/common/Breadcrumbs';
import ActiveFilters from '../components/product/ActiveFilters';
import EmptyState from '../components/product/EmptyState';
import FilterDrawer from '../components/product/FilterDrawer';
import FilterPanel from '../components/product/FilterPanel';
import ListingToolbar from '../components/product/ListingToolbar';
import ProductGrid, { ProductGridSkeleton } from '../components/product/ProductGrid';
import QuickViewModal from '../components/product/QuickViewModal';
import NotFound from './NotFound';
import './ProductListing.css';

const POSSESSIVE = { men: 'Men’s', women: 'Women’s' };

/** Works out the page heading, copy and breadcrumb trail for the current route. */
function describeListing(section, category, filters) {
  if (section) {
    const sectionTitle = SECTION_COPY[section].title;
    const crumbs = [{ label: 'Home', to: '/' }, { label: sectionTitle, to: category ? `/shop/${section}` : undefined }];
    if (!category) return { title: sectionTitle, description: SECTION_COPY[section].description, crumbs };

    const label = categoryLabel(category);
    const title = POSSESSIVE[section] ? `${POSSESSIVE[section]} ${label.toLowerCase()}` : label;
    crumbs.push({ label });
    return { title, description: CATEGORY_DESCRIPTIONS[category] ?? SECTION_COPY[section].description, crumbs };
  }

  const collection = COLLECTIONS[filters.collection];
  if (filters.q && !collection) {
    return {
      title: 'Search results',
      description: `Showing products that match “${filters.q}”.`,
      crumbs: [{ label: 'Home', to: '/' }, { label: 'Search results' }],
    };
  }
  if (collection) {
    return {
      title: collection.title,
      description: collection.description,
      crumbs: [{ label: 'Home', to: '/' }, { label: collection.title }],
    };
  }
  return {
    title: 'All products',
    description: 'Everything from BÉEVA: clothing and accessories for men and women.',
    crumbs: [{ label: 'Home', to: '/' }, { label: 'All products' }],
  };
}

export default function ProductListing() {
  const { section, category } = useParams();
  const { filters, update, toggle, setPrice, setSort, setQuery, clearFilters } = useProductFilters();
  const { status, data, error } = useAsyncData(getProducts);
  const [quickViewProduct, setQuickViewProduct] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const filterButtonRef = useRef(null);

  const validRoute = !section || (SECTION_COPY[section] && (!category || CATEGORY_LABELS[category]));
  const { title, description, crumbs } = describeListing(validRoute ? section : null, category, filters);
  useDocumentTitle(validRoute ? title : 'Page not found');

  const { facets, results, activeCount } = useMemo(() => {
    const all = data ?? [];
    const scoped = scopeProducts(all, section, category);
    const searched = searchProducts(scoped, filters.q);
    return {
      facets: buildFacets(searched, filters),
      results: sortProducts(filterProducts(searched, filters), filters.sort),
      activeCount: countActiveFilters(filters),
    };
  }, [data, section, category, filters]);

  if (!validRoute) return <NotFound />;

  const panelProps = { facets, filters, onToggle: toggle, onPrice: setPrice };

  return (
    <div className="container listing">
      <header className="listing__header">
        <Breadcrumbs items={crumbs} />
        <h1 className="listing__title">{title}</h1>
        <p className="listing__description">{description}</p>
      </header>

      <div className="listing__layout">
        <aside className="listing__sidebar" aria-label="Filters">
          <div className="listing__sidebar-head">
            <h2 className="listing__sidebar-title">Filters</h2>
            {activeCount > 0 && (
              <button type="button" className="text-link listing__clear" onClick={clearFilters}>
                Clear all
              </button>
            )}
          </div>
          <FilterPanel {...panelProps} idPrefix="sidebar" />
        </aside>

        <section className="listing__main" aria-label="Products">
          <ListingToolbar
            count={results.length}
            sort={filters.sort}
            onSort={setSort}
            query={filters.q}
            onSearch={setQuery}
            activeCount={activeCount}
            onOpenFilters={() => setDrawerOpen(true)}
            filterButtonRef={filterButtonRef}
          />

          <ActiveFilters
            filters={filters}
            onToggle={toggle}
            onClearPrice={() => setPrice(null, null)}
            onClearCollection={() => update({ collection: null })}
            onClearQuery={() => setQuery('')}
            onClearAll={clearFilters}
          />

          {status === 'loading' && <ProductGridSkeleton />}
          {status === 'error' && (
            <p className="listing__error" role="alert">
              We could not load products right now. {error?.message}
            </p>
          )}
          {status === 'success' && results.length === 0 && (
            <EmptyState
              query={filters.q}
              hasFilters={activeCount > 0}
              onClearFilters={clearFilters}
              onClearQuery={() => setQuery('')}
            />
          )}
          {status === 'success' && results.length > 0 && (
            <ProductGrid products={results} onQuickView={setQuickViewProduct} />
          )}
        </section>
      </div>

      <FilterDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        returnFocusRef={filterButtonRef}
        resultCount={results.length}
        activeCount={activeCount}
        onClear={clearFilters}
      >
        <FilterPanel {...panelProps} idPrefix="drawer" />
      </FilterDrawer>

      <QuickViewModal product={quickViewProduct} onClose={() => setQuickViewProduct(null)} />
    </div>
  );
}
