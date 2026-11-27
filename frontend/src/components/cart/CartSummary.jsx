import { Link } from 'react-router-dom';
import { BRAND, formatPrice } from '../../config/brand';
import './Cart.css';

/** Subtotal, delivery and total, with progress towards free delivery. */
export default function CartSummary({ subtotal, delivery, total, amountToFreeDelivery, itemCount, blocked }) {
  const threshold = BRAND.shipping.freeShippingThreshold;
  const progress = Math.min(100, Math.round((subtotal / (threshold + 1)) * 100));

  return (
    <aside className="cart-summary" aria-labelledby="cart-summary-title">
      <h2 id="cart-summary-title" className="cart-summary__title">
        Order summary
      </h2>

      <dl className="cart-summary__rows">
        <div>
          <dt>Subtotal ({itemCount} {itemCount === 1 ? 'item' : 'items'})</dt>
          <dd>{formatPrice(subtotal)}</dd>
        </div>
        <div>
          <dt>Delivery</dt>
          <dd>{delivery === 0 ? 'Free' : formatPrice(delivery)}</dd>
        </div>
        <div className="cart-summary__total">
          <dt>Total</dt>
          <dd>{formatPrice(total)}</dd>
        </div>
      </dl>

      {amountToFreeDelivery > 0 ? (
        <div className="cart-summary__shipping">
          <p>Add {formatPrice(amountToFreeDelivery)} more for free delivery.</p>
          <div className="cart-summary__bar" role="presentation">
            <span style={{ width: `${progress}%` }} />
          </div>
        </div>
      ) : (
        <p className="cart-summary__shipping cart-summary__shipping--free">Your order qualifies for free delivery.</p>
      )}

      <Link to="/checkout" className={`btn btn--primary cart-summary__checkout${blocked ? ' cart-summary__checkout--blocked' : ''}`} aria-disabled={blocked} onClick={(event) => blocked && event.preventDefault()}>
        Proceed to checkout
      </Link>
      {blocked && (
        <p className="cart-summary__hint" role="status">
          Remove unavailable items to continue.
        </p>
      )}
      <Link to="/products" className="text-link cart-summary__continue">
        Continue shopping
      </Link>
    </aside>
  );
}
