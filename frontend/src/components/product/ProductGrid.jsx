import ProductCard from './ProductCard';
import './ProductGrid.css';

const badgeFor = (product) => (product.isBestSeller ? 'Best seller' : product.isNew ? 'New' : undefined);

export default function ProductGrid({ products, onQuickView }) {
  return (
    <div className="listing-grid">
      {products.map((product) => (
        <ProductCard
          key={product.id}
          product={product}
          badge={badgeFor(product)}
          showActions
          onQuickView={onQuickView}
        />
      ))}
    </div>
  );
}

export function ProductGridSkeleton({ count = 6 }) {
  return (
    <div className="listing-grid" aria-busy="true">
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="listing-skeleton" aria-hidden="true">
          <div className="listing-skeleton__image" />
          <div className="listing-skeleton__line" />
          <div className="listing-skeleton__line listing-skeleton__line--short" />
        </div>
      ))}
    </div>
  );
}
