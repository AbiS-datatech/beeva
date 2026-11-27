import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { formatPrice } from '../../config/brand';
import { useCart } from '../../hooks/useCart';
import { useToast } from '../../hooks/useToast';
import { useWishlist } from '../../hooks/useWishlist';
import { getOnlyVariant } from '../../services/cartService';
import ImageWithFallback from '../common/ImageWithFallback';
import './ProductCard.css';

const discountPercent = (price, originalPrice) =>
  originalPrice && originalPrice > price ? Math.round(((originalPrice - price) / originalPrice) * 100) : 0;

/**
 * Product tile: image, badges, wishlist heart, name and pricing.
 * The image and name link to /product/:slug; the heart and buttons are separate
 * controls, so using them never navigates away.
 * With `showActions` (listing pages) it also shows Quick view and Add to bag.
 * Add to bag adds straight away when there is nothing to choose; when a size or
 * colour must be picked it opens Quick View instead.
 */
export default function ProductCard({ product, badge, showActions = false, onQuickView }) {
  const { addItem } = useCart();
  const { has, toggle } = useWishlist();
  const toast = useToast();

  const wishlisted = has(product.id);
  const soldOut = product.stock <= 0;
  const discount = discountPercent(product.price, product.originalPrice);
  const href = `/product/${product.slug}`;

  const handleWishlist = () => {
    const saved = toggle(product.id);
    toast.show(saved ? `${product.name} saved to your wishlist.` : `${product.name} removed from your wishlist.`, {
      to: saved ? '/wishlist' : undefined,
      actionLabel: saved ? 'View wishlist' : undefined,
    });
  };

  const handleAddToBag = () => {
    const only = getOnlyVariant(product);
    if (!only) {
      toast.show('Choose a size and colour to add this to your bag.');
      onQuickView?.(product);
      return;
    }
    const outcome = addItem(product, only.size, only.colour, 1);
    if (outcome.ok) {
      toast.show(`${product.name} added to your bag.`, { to: '/cart', actionLabel: 'View bag' });
    } else if (outcome.reason === 'max-reached') {
      toast.show(`You already have the maximum available (${outcome.max}) of ${product.name} in your bag.`);
    } else {
      toast.show(`${product.name} is out of stock.`);
    }
  };

  return (
    <article className={`product-card${soldOut ? ' product-card--soldout' : ''}`}>
      <div className="product-card__media">
        <Link to={href} className="product-card__image-link" tabIndex={-1} aria-hidden="true">
          <ImageWithFallback
            className="product-card__image"
            src={product.image.src}
            srcSet={product.image.srcSet}
            sizes="(min-width: 900px) 25vw, 50vw"
            alt=""
            label={product.name}
          />
        </Link>

        <div className="product-card__badges">
          {soldOut && <span className="product-card__badge product-card__badge--soldout">Sold out</span>}
          {badge && !soldOut && <span className="product-card__badge product-card__badge--label">{badge}</span>}
          {discount > 0 && (
            <span className="product-card__badge product-card__badge--sale">{discount}% off</span>
          )}
        </div>

        <button
          type="button"
          className="product-card__wishlist"
          aria-pressed={wishlisted}
          aria-label={`${wishlisted ? 'Remove' : 'Add'} ${product.name} ${wishlisted ? 'from' : 'to'} wishlist`}
          onClick={handleWishlist}
        >
          <Heart size={20} strokeWidth={1.5} fill={wishlisted ? 'currentColor' : 'none'} aria-hidden="true" />
        </button>
      </div>

      <div className="product-card__info">
        <h3 className="product-card__name">
          <Link to={href}>{product.name}</Link>
        </h3>
        <p className="product-card__price">
          <span className="product-card__current">{formatPrice(product.price)}</span>
          {discount > 0 && (
            <>
              <span className="sr-only">Original price</span>
              <s className="product-card__original">{formatPrice(product.originalPrice)}</s>
            </>
          )}
        </p>

        {showActions && (
          <div className="product-card__actions">
            <button type="button" className="btn btn--outline btn--sm" onClick={() => onQuickView?.(product)}>
              Quick view
            </button>
            <button type="button" className="btn btn--primary btn--sm" disabled={soldOut} onClick={handleAddToBag}>
              {soldOut ? 'Sold out' : 'Add to bag'}
            </button>
          </div>
        )}
      </div>
    </article>
  );
}
