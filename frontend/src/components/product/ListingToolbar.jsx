import { useId, useState } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { SORT_OPTIONS } from '../../data/listingContent';
import './ListingToolbar.css';

/** Search-within-results box. Submitting writes ?q= to the URL; shows the URL value when it changes. */
function ListingSearch({ query, onSearch }) {
  const inputId = useId();
  const [value, setValue] = useState(query);
  const [lastQuery, setLastQuery] = useState(query);

  // Keep the box in step when ?q= changes from elsewhere (header search, chip removal)
  if (lastQuery !== query) {
    setLastQuery(query);
    setValue(query);
  }

  const submit = (event) => {
    event.preventDefault();
    onSearch(value);
  };

  return (
    <form role="search" className="listing-search" onSubmit={submit}>
      <label htmlFor={inputId} className="sr-only">
        Search products
      </label>
      <Search size={18} strokeWidth={1.5} aria-hidden="true" />
      <input
        id={inputId}
        type="search"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder="Search by name, category or keyword"
        autoComplete="off"
      />
      {value && (
        <button
          type="button"
          className="listing-search__clear"
          aria-label="Clear search"
          onClick={() => {
            setValue('');
            onSearch('');
          }}
        >
          <X size={16} strokeWidth={1.75} aria-hidden="true" />
        </button>
      )}
      <button type="submit" className="listing-search__submit">
        Search
      </button>
    </form>
  );
}

/** Product count, search, sort dropdown and (on small screens) the Filters button. */
export default function ListingToolbar({ count, sort, onSort, query, onSearch, activeCount, onOpenFilters, filterButtonRef }) {
  const sortId = useId();

  return (
    <div className="listing-toolbar">
      <ListingSearch query={query} onSearch={onSearch} />

      <div className="listing-toolbar__row">
        <p className="listing-toolbar__count" aria-live="polite">
          {count} {count === 1 ? 'product' : 'products'}
        </p>

        <div className="listing-toolbar__controls">
          <button ref={filterButtonRef} type="button" className="listing-toolbar__filters btn btn--outline btn--sm" onClick={onOpenFilters}>
            <SlidersHorizontal size={16} strokeWidth={1.5} aria-hidden="true" />
            Filters{activeCount > 0 ? ` (${activeCount})` : ''}
          </button>

          <div className="listing-toolbar__sort">
            <label htmlFor={sortId}>Sort by</label>
            <select id={sortId} value={sort} onChange={(event) => onSort(event.target.value)}>
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>
    </div>
  );
}
