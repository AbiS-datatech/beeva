import { useRef } from 'react';
import { X } from 'lucide-react';
import useBodyScrollLock from '../../hooks/useBodyScrollLock';
import useEscapeKey from '../../hooks/useEscapeKey';
import useFocusTrap from '../../hooks/useFocusTrap';
import './FilterDrawer.css';

/** Mobile and tablet filter drawer (below 1024px). Wraps the shared FilterPanel. */
export default function FilterDrawer({ open, onClose, returnFocusRef, resultCount, activeCount, onClear, children }) {
  const panelRef = useRef(null);

  useBodyScrollLock(open);
  useEscapeKey(onClose, open);
  useFocusTrap(panelRef, open, returnFocusRef);

  if (!open) return null;

  return (
    <div className="filter-drawer">
      <button type="button" className="filter-drawer__backdrop" aria-label="Close filters" tabIndex={-1} onClick={onClose} />
      <div ref={panelRef} className="filter-drawer__panel" role="dialog" aria-modal="true" aria-label="Filters">
        <div className="filter-drawer__top">
          <h2 className="filter-drawer__title">Filters</h2>
          <button type="button" className="icon-btn" aria-label="Close filters" onClick={onClose} data-autofocus>
            <X size={22} strokeWidth={1.5} aria-hidden="true" />
          </button>
        </div>
        <div className="filter-drawer__body">{children}</div>
        <div className="filter-drawer__footer">
          <button type="button" className="btn btn--outline" onClick={onClear} disabled={activeCount === 0}>
            Clear all
          </button>
          <button type="button" className="btn btn--primary" onClick={onClose}>
            Show {resultCount} {resultCount === 1 ? 'product' : 'products'}
          </button>
        </div>
      </div>
    </div>
  );
}
