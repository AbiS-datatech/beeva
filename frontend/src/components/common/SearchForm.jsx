import { useId, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import { BRAND } from '../../config/brand';
import './SearchForm.css';

/**
 * Search box shared by the desktop search panel and the mobile drawer.
 * Submitting navigates to /products?q=<term>.
 */
export default function SearchForm({ autoFocus = false, onSearch, className = '' }) {
  const navigate = useNavigate();
  const inputId = useId();
  const [query, setQuery] = useState('');

  const handleSubmit = (event) => {
    event.preventDefault();
    const term = query.trim();
    if (!term) return;
    navigate(`/products?q=${encodeURIComponent(term)}`);
    setQuery('');
    onSearch?.(term);
  };

  return (
    <form role="search" className={`search-form ${className}`.trim()} onSubmit={handleSubmit}>
      <label htmlFor={inputId} className="sr-only">
        Search {BRAND.name}
      </label>
      <Search size={20} strokeWidth={1.5} aria-hidden="true" />
      <input
        id={inputId}
        type="search"
        className="search-form__input"
        placeholder="Search clothing and accessories"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        autoComplete="off"
        autoFocus={autoFocus}
      />
      <button type="submit" className="search-form__submit">
        Search
      </button>
    </form>
  );
}
