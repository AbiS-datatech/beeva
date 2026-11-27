import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useWishlist } from '../hooks/useWishlist';
import useAsyncData from '../hooks/useAsyncData';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { getProducts } from '../services/productService';
import ProductGrid, { ProductGridSkeleton } from '../components/product/ProductGrid';
import QuickViewModal from '../components/product/QuickViewModal';
import './WishlistPage.css';

export default function WishlistPage() {
  useDocumentTitle('Wishlist');
  const { entries, count, clear, remove } = useWishlist();
  const { status, data } = useAsyncData(getProducts);
  const [quickViewProduct, setQuickViewProduct] = useState(null);

  // Newest saved first
  const products = useMemo(() => {
    if (!data) return [];
    const byId = new Map(data.map((product) => [product.id, product]));
    return [...entries].reverse().map((entry) => byId.get(entry.id)).filter(Boolean);
  }, [data, entries]);

  // Drop saved ids that no longer exist in the catalogue so the header count stays truthful
  useEffect(() => {
    if (!data) return;
    const known = new Set(data.map((product) => product.id));
    entries.forEach((entry) => {
      if (!known.has(entry.id)) remove(entry.id);
    });
  }, [data, entries, remove]);

  if (count === 0) {
    return (
      <div className="container wishlist wishlist--empty">
        <h1 className="wishlist__title">Your wishlist is empty</h1>
        <p className="wishlist__text">Tap the heart on any piece you love and it will be saved here, even if you close the tab.</p>
        <Link to="/products" className="btn btn--primary">
          Shop now
        </Link>
      </div>
    );
  }

  return (
    <div className="container wishlist">
      <header className="wishlist__header">
        <div>
          <h1 className="wishlist__title">Wishlist</h1>
          <p className="wishlist__text">
            {count} saved {count === 1 ? 'piece' : 'pieces'}
          </p>
        </div>
        <button type="button" className="text-link wishlist__clear" onClick={clear}>
          Clear wishlist
        </button>
      </header>

      {status === 'loading' && <ProductGridSkeleton count={Math.min(count, 6)} />}
      {status === 'success' && <ProductGrid products={products} onQuickView={setQuickViewProduct} />}

      <QuickViewModal product={quickViewProduct} onClose={() => setQuickViewProduct(null)} />
    </div>
  );
}
