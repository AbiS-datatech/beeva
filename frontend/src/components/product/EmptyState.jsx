import { Link } from 'react-router-dom';
import './EmptyState.css';

/** Shown when no product matches. Offers the quickest ways back to results. */
export default function EmptyState({ query, hasFilters, onClearFilters, onClearQuery }) {
  const title = query
    ? `No results for “${query}”`
    : hasFilters
      ? 'No products match these filters'
      : 'Nothing here yet';

  return (
    <div className="empty-state" role="status">
      <h2 className="empty-state__title">{title}</h2>
      <p className="empty-state__text">
        {query
          ? 'Check the spelling, try a more general word such as “shirt” or “watch”, or remove some filters.'
          : hasFilters
            ? 'Try removing a filter or widening the price range to see more.'
            : 'We are adding to this collection. Explore the rest of the store in the meantime.'}
      </p>
      <div className="empty-state__actions">
        {hasFilters && (
          <button type="button" className="btn btn--primary" onClick={onClearFilters}>
            Clear all filters
          </button>
        )}
        {query && (
          <button type="button" className="btn btn--outline" onClick={onClearQuery}>
            Clear search
          </button>
        )}
      </div>
      <p className="empty-state__browse">
        Or browse <Link to="/shop/men" className="text-link">men</Link>,{' '}
        <Link to="/shop/women" className="text-link">women</Link> or{' '}
        <Link to="/shop/accessories" className="text-link">accessories</Link>.
      </p>
    </div>
  );
}
