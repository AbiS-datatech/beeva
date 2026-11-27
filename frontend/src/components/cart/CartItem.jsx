import { Link } from 'react-router-dom';
import { Trash2 } from 'lucide-react';
import { formatPrice } from '../../config/brand';
import ImageWithFallback from '../common/ImageWithFallback';
import QuantityStepper from '../common/QuantityStepper';
import './Cart.css';

/** One bag line: product, chosen size and colour, quantity, line total and remove. */
export default function CartItem({ item, onQuantity, onRemove }) {
  const href = `/product/${item.slug}`;
  const lineTotal = item.unitPrice * item.quantity;
  const showSize = item.size !== 'One Size';
  const atLimit = !item.unavailable && item.quantity >= item.maxQty;

  return (
    <li className={`cart-item${item.unavailable ? ' cart-item--unavailable' : ''}`}>
      <Link to={href} className="cart-item__image" tabIndex={-1} aria-hidden="true">
        <ImageWithFallback
          src={item.image.src}
          srcSet={item.image.srcSet}
          sizes="120px"
          alt=""
          label={item.name}
        />
      </Link>

      <div className="cart-item__body">
        <div className="cart-item__head">
          <h2 className="cart-item__name">
            <Link to={href}>{item.name}</Link>
          </h2>
          <p className="cart-item__total">{item.unavailable ? '' : formatPrice(lineTotal)}</p>
        </div>

        <p className="cart-item__meta">
          {showSize && <span>Size: {item.size}</span>}
          <span className="cart-item__colour">
            <span className="cart-item__swatch" style={{ backgroundColor: item.colour.hex }} aria-hidden="true" />
            Colour: {item.colour.name}
          </span>
        </p>

        <p className="cart-item__price">
          {formatPrice(item.unitPrice)}
          {item.originalPrice && item.originalPrice > item.unitPrice && (
            <s className="cart-item__original">{formatPrice(item.originalPrice)}</s>
          )}
          <span className="cart-item__each"> each</span>
        </p>

        {item.unavailable ? (
          <p className="cart-item__note cart-item__note--warn" role="alert">
            This item is no longer available. Remove it to continue.
          </p>
        ) : (
          atLimit && (
            <p className="cart-item__note">
              {item.maxQty === 1 ? 'Only 1 available.' : `Maximum quantity of ${item.maxQty} reached.`}
            </p>
          )
        )}

        <div className="cart-item__controls">
          <QuantityStepper
            value={item.quantity}
            max={item.maxQty}
            disabled={item.unavailable}
            label={`Quantity of ${item.name}`}
            onChange={(next) => onQuantity(item.key, next)}
          />
          <button type="button" className="cart-item__remove" onClick={() => onRemove(item.key)}>
            <Trash2 size={16} strokeWidth={1.5} aria-hidden="true" />
            Remove<span className="sr-only"> {item.name}</span>
          </button>
        </div>
      </div>
    </li>
  );
}
