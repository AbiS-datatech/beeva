import useAsyncData from '../../hooks/useAsyncData';
import ProductCard from '../product/ProductCard';
import SectionHeading from '../common/SectionHeading';
import './ProductSection.css';

const SKELETON_COUNT = 4;

/**
 * Titled product grid fed by a loader function (see services/productService.js).
 * Handles loading and error states. `badge` labels every card, e.g. "Best seller".
 */
export default function ProductSection({ id, title, text, loader, viewAllTo, badge }) {
  const { status, data, error } = useAsyncData(loader);

  return (
    <section className="container home-section" aria-labelledby={id}>
      <SectionHeading id={id} title={title} text={text} linkTo={viewAllTo} />

      {status === 'loading' && (
        <div className="product-grid" aria-busy="true">
          {Array.from({ length: SKELETON_COUNT }, (_, index) => (
            <div key={index} className="product-skeleton" aria-hidden="true">
              <div className="product-skeleton__image" />
              <div className="product-skeleton__line" />
              <div className="product-skeleton__line product-skeleton__line--short" />
            </div>
          ))}
        </div>
      )}

      {status === 'error' && (
        <p className="product-section__error" role="alert">
          We could not load these products right now. {error?.message}
        </p>
      )}

      {status === 'success' && (
        <div className="product-grid">
          {data.map((product) => (
            <ProductCard key={product.id} product={product} badge={badge} />
          ))}
        </div>
      )}
    </section>
  );
}
