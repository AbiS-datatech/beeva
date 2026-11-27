import { useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Heart, Menu, Search, ShoppingBag, User, X } from 'lucide-react';
import Logo from '../common/Logo';
import SearchForm from '../common/SearchForm';
import MegaMenu from './MegaMenu';
import MobileNav from './MobileNav';
import { useAuth } from '../../hooks/useAuth';
import { useCart } from '../../hooks/useCart';
import { useWishlist } from '../../hooks/useWishlist';
import useEscapeKey from '../../hooks/useEscapeKey';
import './Header.css';

/**
 * Site header: hamburger (below 1024px), logo, desktop mega menu and the
 * search / account / wishlist / bag actions.
 * The bag and wishlist counts come from the cart and wishlist contexts.
 */
export default function Header() {
  const { isAuthenticated } = useAuth();
  const { itemCount: cartCount } = useCart();
  const { count: wishlistCount } = useWishlist();
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [lastPath, setLastPath] = useState(pathname);
  const menuButtonRef = useRef(null);

  // Close the drawer and search panel whenever the route changes.
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setMenuOpen(false);
    setSearchOpen(false);
  }

  useEscapeKey(() => setSearchOpen(false), searchOpen);

  const closeMenu = () => setMenuOpen(false);

  return (
    <>
      <header className="site-header">
        <div className="container site-header__bar">
          <button
            ref={menuButtonRef}
            type="button"
            className="icon-btn site-header__menu-btn"
            aria-label="Open menu"
            aria-expanded={menuOpen}
            aria-controls="mobile-nav"
            onClick={() => setMenuOpen(true)}
          >
            <Menu size={24} strokeWidth={1.5} aria-hidden="true" />
          </button>

          <Logo className="site-header__logo" />

          <MegaMenu />

          <div className="site-header__actions">
            <button
              type="button"
              className="icon-btn"
              aria-label={searchOpen ? 'Close search' : 'Search'}
              aria-expanded={searchOpen}
              onClick={() => setSearchOpen((value) => !value)}
            >
              {searchOpen ? (
                <X size={22} strokeWidth={1.5} aria-hidden="true" />
              ) : (
                <Search size={22} strokeWidth={1.5} aria-hidden="true" />
              )}
            </button>

            <Link to={isAuthenticated ? '/account' : '/login'} className="icon-btn site-header__secondary" aria-label={isAuthenticated ? 'My account' : 'Sign in'}>
              <User size={22} strokeWidth={1.5} aria-hidden="true" />
            </Link>

            <Link
              to="/wishlist"
              className="icon-btn site-header__secondary"
              aria-label={`Wishlist, ${wishlistCount} items`}
            >
              <Heart size={22} strokeWidth={1.5} aria-hidden="true" />
              <span className={`badge${wishlistCount > 0 ? ' badge--active' : ''}`} aria-hidden="true">
                {wishlistCount}
              </span>
            </Link>

            <Link to="/cart" className="icon-btn" aria-label={`Shopping bag, ${cartCount} items`}>
              <ShoppingBag size={22} strokeWidth={1.5} aria-hidden="true" />
              <span className={`badge${cartCount > 0 ? ' badge--active' : ''}`} aria-hidden="true">
                {cartCount}
              </span>
            </Link>
          </div>
        </div>

        {searchOpen && (
          <div className="search-panel">
            <div className="container">
              <SearchForm autoFocus onSearch={() => setSearchOpen(false)} />
            </div>
          </div>
        )}
      </header>

      <MobileNav
        id="mobile-nav"
        open={menuOpen}
        onClose={closeMenu}
        returnFocusRef={menuButtonRef}
        cartCount={cartCount}
        wishlistCount={wishlistCount}
      />
    </>
  );
}
