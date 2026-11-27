import { X } from 'lucide-react';
import { formatPrice } from '../../config/brand';
import { COLLECTIONS, categoryLabel } from '../../data/listingContent';
import './ActiveFilters.css';

const priceLabel = (min, max) => {
  if (min !== null && max !== null) return `${formatPrice(min)} to ${formatPrice(max)}`;
  if (min !== null) return `Above ${formatPrice(min)}`;
  return `Up to ${formatPrice(max)}`;
};

/** Removable chips for every active filter, plus a Clear all button. */
export default function ActiveFilters({ filters, onToggle, onClearPrice, onClearCollection, onClearQuery, onClearAll }) {
  const chips = [];

  if (filters.q) chips.push({ id: 'q', label: `Search: “${filters.q}”`, remove: onClearQuery });
  if (filters.collection) {
    chips.push({
      id: 'collection',
      label: COLLECTIONS[filters.collection]?.title ?? filters.collection,
      remove: onClearCollection,
    });
  }
  filters.categories.forEach((value) =>
    chips.push({ id: `category-${value}`, label: categoryLabel(value), remove: () => onToggle('category', value) }),
  );
  if (filters.minPrice !== null || filters.maxPrice !== null) {
    chips.push({ id: 'price', label: priceLabel(filters.minPrice, filters.maxPrice), remove: onClearPrice });
  }
  filters.sizes.forEach((value) =>
    chips.push({ id: `size-${value}`, label: `Size ${value}`, remove: () => onToggle('size', value) }),
  );
  filters.colours.forEach((value) =>
    chips.push({ id: `colour-${value}`, label: value, remove: () => onToggle('colour', value) }),
  );
  filters.availability.forEach((value) =>
    chips.push({
      id: `availability-${value}`,
      label: value === 'in-stock' ? 'In stock' : 'Out of stock',
      remove: () => onToggle('availability', value),
    }),
  );

  if (chips.length === 0) return null;
  const filterChipCount = chips.filter((chip) => chip.id !== 'q').length;

  return (
    <div className="active-filters" aria-label="Active filters" role="group">
      <ul className="active-filters__list">
        {chips.map((chip) => (
          <li key={chip.id}>
            <button type="button" className="active-filters__chip" onClick={chip.remove}>
              {chip.label}
              <X size={14} strokeWidth={1.75} aria-hidden="true" />
              <span className="sr-only">Remove filter</span>
            </button>
          </li>
        ))}
      </ul>
      {filterChipCount > 1 && (
        <button type="button" className="text-link active-filters__clear" onClick={onClearAll}>
          Clear all
        </button>
      )}
    </div>
  );
}
