import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, Heart, ShoppingBag, User, X } from 'lucide-react';
import { BRAND } from '../../config/brand';
import { NAV_SECTIONS } from '../../config/navigation';
import Logo from '../common/Logo';
import SearchForm from '../common/SearchForm';
import { useAuth } from '../../hooks/useAuth';
import useBodyScrollLock from '../../hooks/useBodyScrollLock';
import useEscapeKey from '../../hooks/useEscapeKey';
import useFocusTrap from '../../hooks/useFocusTrap';
import './MobileNav.css';

/**
 * Slide-in navigation drawer for tablet and mobile (below 1024px).
 * Locks body scroll, closes on Escape / backdrop / link click, traps focus
 * while open and returns focus to the hamburger button on close.
 * Renders the same NAV_SECTIONS data as the desktop mega menu.
 */
export default function MobileNav({
  id,
  open,
  onClose,
  returnFocusRef,
  cartCount = 0,
  wishlistCount = 0,
}) {
  const { isAuthenticated } = useAuth();
  const panelRef = useRef(null);
  const [expandedId, setExpandedId] = useState(null);

  useBodyScrollLock(open);
  useEscapeKey(onClose, open);
  useFocusTrap(panelRef, open, returnFocusRef);

  // The drawer is hidden on desktop, so close it if the window grows past 1024px.
  useEffect(() => {
    if (!open) return undefined;
    const query = window.matchMedia('(min-width: 1024px)');
    const handleChange = (event) => {
      if (event.matches) onClose();
    };
    query.addEventListener('change', handleChange);
    return () => query.removeEventListener('change', handleChange);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="mobile-nav" id={id}>
      <button
        type="button"
        className="mobile-nav__backdrop"
        aria-label="Close menu"
        tabIndex={-1}
        onClick={onClose}
      />

      <div ref={panelRef} className="mobile-nav__panel" role="dialog" aria-modal="true" aria-label="Main menu">
        <div className="mobile-nav__top">
          <Logo onClick={onClose} />
          <button type="button" className="icon-btn" aria-label="Close menu" onClick={onClose} data-autofocus>
            <X size={22} strokeWidth={1.5} aria-hidden="true" />
          </button>
        </div>

        <div className="mobile-nav__search">
          <SearchForm onSearch={onClose} />
        </div>

        <nav aria-label="Mobile">
          <ul className="mobile-nav__sections">
            {NAV_SECTIONS.map((section) => {
              const isExpanded = expandedId === section.id;
              const panelId = `${id}-panel-${section.id}`;

              return (
                <li key={section.id} className="mobile-nav__section">
                  <button
                    type="button"
                    className="mobile-nav__toggle"
                    aria-expanded={isExpanded}
                    aria-controls={panelId}
                    onClick={() => setExpandedId(isExpanded ? null : section.id)}
                  >
                    {section.label}
                    <ChevronDown size={20} strokeWidth={1.5} className="mobile-nav__chevron" aria-hidden="true" />
                  </button>

                  <div id={panelId} className="mobile-nav__accordion" data-open={isExpanded}>
                    <div className="mobile-nav__accordion-inner">
                      <Link to={section.path} className="mobile-nav__all" onClick={onClose}>
                        Shop all {section.label.toLowerCase()}
                      </Link>

                      {section.groups.map((group) => (
                        <div key={group.title} className="mobile-nav__group">
                          <Link to={group.path} className="mobile-nav__group-title" onClick={onClose}>
                            {group.title}
                          </Link>
                          {group.links.length > 0 && (
                            <ul>
                              {group.links.map((link) => (
                                <li key={link.path}>
                                  <Link to={link.path} className="mobile-nav__link" onClick={onClose}>
                                    {link.label}
                                  </Link>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </nav>

        <ul className="mobile-nav__utility">
          <li>
            <Link to={isAuthenticated ? '/account' : '/login'} onClick={onClose}>
              <User size={20} strokeWidth={1.5} aria-hidden="true" />
              {isAuthenticated ? 'My account' : 'Sign in'}
            </Link>
          </li>
          <li>
            <Link to="/wishlist" onClick={onClose}>
              <Heart size={20} strokeWidth={1.5} aria-hidden="true" />
              Wishlist
              <span className="mobile-nav__count">{wishlistCount}</span>
            </Link>
          </li>
          <li>
            <Link to="/cart" onClick={onClose}>
              <ShoppingBag size={20} strokeWidth={1.5} aria-hidden="true" />
              Shopping bag
              <span className="mobile-nav__count">{cartCount}</span>
            </Link>
          </li>
        </ul>

        <p className="mobile-nav__contact">
          {BRAND.contact.email}
          <br />
          {BRAND.contact.phone}
        </p>
      </div>
    </div>
  );
}
