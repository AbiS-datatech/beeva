import { PRICE_PRESETS } from '../../data/listingContent';
import { formatPrice } from '../../config/brand';
import './FilterPanel.css';

function CheckOption({ name, value, label, count, checked, onChange, swatch }) {
  const unavailable = count === 0 && !checked;
  return (
    <label className={`filter-check${unavailable ? ' filter-check--empty' : ''}`}>
      <input type="checkbox" name={name} value={value} checked={checked} disabled={unavailable} onChange={onChange} />
      {swatch && <span className="filter-check__swatch" style={{ backgroundColor: swatch }} aria-hidden="true" />}
      <span className="filter-check__label">{label}</span>
      <span className="filter-check__count">{count}</span>
    </label>
  );
}

/** Uncontrolled min/max inputs applied on submit; remounted (via key) when the URL values change. */
function PriceRange({ min, max, bounds, onApply }) {
  const handleSubmit = (event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const read = (key) => (data.get(key) === '' ? null : Number(data.get(key)));
    let low = read('min');
    let high = read('max');
    if (low !== null && high !== null && low > high) [low, high] = [high, low];
    onApply(low, high);
  };

  return (
    <form className="price-range" onSubmit={handleSubmit}>
      <label>
        <span className="sr-only">Minimum price in rupees</span>
        <input type="number" name="min" min="0" inputMode="numeric" placeholder={`₹${bounds.min}`} defaultValue={min ?? ''} />
      </label>
      <span aria-hidden="true">to</span>
      <label>
        <span className="sr-only">Maximum price in rupees</span>
        <input type="number" name="max" min="0" inputMode="numeric" placeholder={`₹${bounds.max}`} defaultValue={max ?? ''} />
      </label>
      <button type="submit" className="btn btn--outline btn--sm">
        Apply
      </button>
    </form>
  );
}

/**
 * Filter groups: category, price, size, colour, availability.
 * Size options only appear when products in the current view use sizes.
 */
export default function FilterPanel({ facets, filters, onToggle, onPrice, idPrefix = 'filters' }) {
  const presetActive = (preset) => filters.minPrice === preset.min && filters.maxPrice === preset.max;
  const anyPrice = filters.minPrice === null && filters.maxPrice === null;

  return (
    <div className="filter-panel">
      {facets.categories.length > 1 && (
        <details className="filter-group" open>
          <summary>Category</summary>
          <div className="filter-group__body">
            {facets.categories.map((option) => (
              <CheckOption
                key={option.value}
                name={`${idPrefix}-category`}
                {...option}
                checked={filters.categories.includes(option.value)}
                onChange={() => onToggle('category', option.value)}
              />
            ))}
          </div>
        </details>
      )}

      <details className="filter-group" open>
        <summary>Price</summary>
        <div className="filter-group__body">
          <label className="filter-radio">
            <input type="radio" name={`${idPrefix}-price`} checked={anyPrice} onChange={() => onPrice(null, null)} />
            <span>Any price</span>
          </label>
          {PRICE_PRESETS.map((preset) => (
            <label key={preset.id} className="filter-radio">
              <input
                type="radio"
                name={`${idPrefix}-price`}
                checked={presetActive(preset)}
                onChange={() => onPrice(preset.min, preset.max)}
              />
              <span>{preset.label}</span>
            </label>
          ))}
          <PriceRange
            key={`${filters.minPrice}-${filters.maxPrice}`}
            min={filters.minPrice}
            max={filters.maxPrice}
            bounds={facets.priceBounds}
            onApply={onPrice}
          />
          <p className="filter-group__hint">
            In this view: {formatPrice(facets.priceBounds.min)} to {formatPrice(facets.priceBounds.max)}
          </p>
        </div>
      </details>

      {facets.sizes.length > 0 && (
        <details className="filter-group" open>
          <summary>Size</summary>
          <div className="filter-group__body filter-group__body--chips">
            {facets.sizes.map((option) => {
              const checked = filters.sizes.includes(option.value);
              const unavailable = option.count === 0 && !checked;
              return (
                <label key={option.value} className={`size-chip${unavailable ? ' size-chip--empty' : ''}`}>
                  <input
                    type="checkbox"
                    name={`${idPrefix}-size`}
                    value={option.value}
                    checked={checked}
                    disabled={unavailable}
                    onChange={() => onToggle('size', option.value)}
                  />
                  <span>{option.label}</span>
                </label>
              );
            })}
          </div>
        </details>
      )}

      {facets.colours.length > 0 && (
        <details className="filter-group" open>
          <summary>Colour</summary>
          <div className="filter-group__body">
            {facets.colours.map((option) => (
              <CheckOption
                key={option.value}
                name={`${idPrefix}-colour`}
                value={option.value}
                label={option.label}
                count={option.count}
                swatch={option.hex}
                checked={filters.colours.includes(option.value)}
                onChange={() => onToggle('colour', option.value)}
              />
            ))}
          </div>
        </details>
      )}

      <details className="filter-group" open>
        <summary>Availability</summary>
        <div className="filter-group__body">
          {facets.availability.map((option) => (
            <CheckOption
              key={option.value}
              name={`${idPrefix}-availability`}
              {...option}
              checked={filters.availability.includes(option.value)}
              onChange={() => onToggle('availability', option.value)}
            />
          ))}
        </div>
      </details>
    </div>
  );
}
