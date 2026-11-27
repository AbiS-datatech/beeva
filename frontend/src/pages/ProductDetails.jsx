import { useCallback, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { formatPrice } from '../config/brand';
import { categoryLabel, SECTION_COPY } from '../data/listingContent';
import useAsyncData from '../hooks/useAsyncData';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { getProductBySlug, getRelatedProducts, invalidateProductCache } from '../services/productService';
import Breadcrumbs from '../components/common/Breadcrumbs';
import ProductGallery from '../components/product/ProductGallery';
import ProductGrid from '../components/product/ProductGrid';
import PurchaseOptions from '../components/product/PurchaseOptions';
import SectionHeading from '../components/common/SectionHeading';
import ReviewsSection from '../components/reviews/ReviewsSection';
import StarRating from '../components/reviews/StarRating';
import NotFound from './NotFound';
import './ProductDetails.css';

const discountPercent = (price, originalPrice) =>
  originalPrice && originalPrice > price ? Math.round(((originalPrice - price) / originalPrice) * 100) : 0;

function DetailsSkeleton() {
  return (
    <div className="container details details--loading" aria-busy="true">
      <div className="details__skeleton-image" />
      <div className="details__skeleton-lines">
        <div />
        <div />
        <div />
      </div>
    </div>
  );
}

export default function ProductDetails() {
  const { slug } = useParams();
  const loadProduct = useCallback(() => getProductBySlug(slug), [slug]);
  const [reloadKey, setReloadKey] = useState(0);
  const { status, data: product } = useAsyncData(loadProduct, reloadKey);

  const loadRelated = useCallback(() => (product ? getRelatedProducts(product, 4) : Promise.resolve([])), [product]);
  const { data: related } = useAsyncData(loadRelated);

  useDocumentTitle(product ? product.name : status === 'loading' ? 'Loading' : 'Product not found');

  if (status === 'loading') return <DetailsSkeleton />;
  if (status === 'error' || !product) return <NotFound />;

  const discount = discountPercent(product.price, product.originalPrice);
  const sectionTitle = SECTION_COPY[product.section].title;
  const category = categoryLabel(product.category);
  const crumbs = [
    { label: 'Home', to: '/' },
    { label: sectionTitle, to: `/shop/${product.section}` },
    { label: category, to: `/shop/${product.section}/${product.category}` },
    { label: product.name },
  ];

  return (
    <div className="container details">
      <Breadcrumbs items={crumbs} />

      <div className="details__layout">
        <ProductGallery key={product.id} product={product} />

        <div className="details__info">
          <p className="details__category">{category}</p>
          <h1 className="details__title">{product.name}</h1>
          {product.rating.count > 0 && (
            <a href="#reviews" className="details__rating">
              <StarRating value={product.rating.average} />
              <span>{product.rating.average.toFixed(1)} ({product.rating.count})</span>
            </a>
          )}

          <p className="details__price">
            <span className="details__current">{formatPrice(product.price)}</span>
            {discount > 0 && (
              <>
                <span className="sr-only">Original price</span>
                <s className="details__original">{formatPrice(product.originalPrice)}</s>
                <span className="details__discount">{discount}% off</span>
              </>
            )}
          </p>

          <p className="details__description">{product.description}</p>

          <PurchaseOptions key={product.id} product={product} idPrefix="pd" />

          <dl className="details__facts">
            <div>
              <dt>Category</dt>
              <dd>
                <Link to={`/shop/${product.section}/${product.category}`} className="text-link">
                  {category}
                </Link>
              </dd>
            </div>
            <div>
              <dt>Collection</dt>
              <dd>{sectionTitle}</dd>
            </div>
            <div>
              <dt>Colours</dt>
              <dd>{product.colors.map((colour) => colour.name).join(', ')}</dd>
            </div>
            <div>
              <dt>Sizes</dt>
              <dd>{product.sizes.length > 0 ? product.sizes.join(', ') : 'One Size'}</dd>
            </div>
          </dl>
        </div>
      </div>

      <ReviewsSection key={product.id} product={product} onChanged={() => { invalidateProductCache(); setReloadKey((value) => value + 1); }} />

      {related && related.length > 0 && (
        <section className="details__related" aria-labelledby="related-title">
          <SectionHeading id="related-title" title="You may also like" />
          <ProductGrid products={related} />
        </section>
      )}
    </div>
  );
}
