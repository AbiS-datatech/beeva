import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { X } from 'lucide-react';
import { formatPrice } from '../../config/brand';
import { categoryLabel } from '../../data/listingContent';
import useBodyScrollLock from '../../hooks/useBodyScrollLock';
import useEscapeKey from '../../hooks/useEscapeKey';
import useFocusTrap from '../../hooks/useFocusTrap';
import ImageWithFallback from '../common/ImageWithFallback';
import PurchaseOptions from './PurchaseOptions';
import './QuickViewModal.css';

/** Product preview with size/colour selection, quantity, Add to bag and wishlist. */
export default function QuickViewModal({ product, onClose }) {
  const dialogRef = useRef(null);
  const open = Boolean(product);

  useBodyScrollLock(open);
  useEscapeKey(onClose, open);
  useFocusTrap(dialogRef, open, null);

  if (!product) return null;

  const discount =
    product.originalPrice && product.originalPrice > product.price
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : 0;

  return (
    <div className="quick-view">
      <button type="button" className="quick-view__backdrop" aria-label="Close quick view" tabIndex={-1} onClick={onClose} />
      <div ref={dialogRef} className="quick-view__dialog" role="dialog" aria-modal="true" aria-labelledby="quick-view-title">
        <button type="button" className="icon-btn quick-view__close" aria-label="Close quick view" onClick={onClose} data-autofocus>
          <X size={22} strokeWidth={1.5} aria-hidden="true" />
        </button>

        <div className="quick-view__media">
          <ImageWithFallback
            className="quick-view__image"
            src={product.image.src}
            srcSet={product.image.srcSet}
            sizes="(min-width: 768px) 320px, 90vw"
            alt={product.image.alt}
            label={product.name}
          />
        </div>

        <div className="quick-view__info">
          <p className="quick-view__category">{categoryLabel(product.category)}</p>
          <h2 id="quick-view-title" className="quick-view__title">
            {product.name}
          </h2>

          <p className="quick-view__price">
            <span className="quick-view__current">{formatPrice(product.price)}</span>
            {discount > 0 && (
              <>
                <s className="quick-view__original">{formatPrice(product.originalPrice)}</s>
                <span className="quick-view__discount">{discount}% off</span>
              </>
            )}
          </p>

          <p className="quick-view__description">{product.description}</p>

          <PurchaseOptions key={product.id} product={product} idPrefix="qv" />

          <Link to={`/product/${product.slug}`} className="text-link quick-view__link" onClick={onClose}>
            View product details
          </Link>
        </div>
      </div>
    </div>
  );
}
