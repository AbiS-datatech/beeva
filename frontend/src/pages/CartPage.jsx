import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '../hooks/useCart';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { validateCart } from '../services/orderService';
import { errorMessage } from '../services/apiClient';
import CartItem from '../components/cart/CartItem';
import CartSummary from '../components/cart/CartSummary';
import './CartPage.css';

export default function CartPage() {
  useDocumentTitle('Shopping bag');
  const cart = useCart();
  const { applyServerValidation } = cart;
  const [confirmClear, setConfirmClear] = useState(false);
  const [syncError, setSyncError] = useState('');
  const itemsRef = useRef(cart.items);
  const hadItems = cart.items.length > 0;

  useEffect(() => {
    itemsRef.current = cart.items;
  }, [cart.items]);

  // Re-price and stock-check the bag on the server when the page opens (client prices are never trusted)
  useEffect(() => {
    if (!hadItems) return undefined;
    let cancelled = false;
    validateCart(itemsRef.current)
      .then((result) => {
        if (!cancelled) {
          applyServerValidation(result.items);
          setSyncError('');
        }
      })
      .catch((error) => {
        if (!cancelled) setSyncError(`${errorMessage(error)} Prices and stock will be checked again at checkout.`);
      });
    return () => {
      cancelled = true;
    };
  }, [hadItems, applyServerValidation]);

  if (cart.items.length === 0) {
    return (
      <div className="container cart cart--empty">
        <h1 className="cart__title">Your bag is empty</h1>
        <p className="cart__empty-text">When you add something it will appear here, and stay here if you leave and come back.</p>
        <Link to="/products" className="btn btn--primary">
          Continue shopping
        </Link>
      </div>
    );
  }

  const hasUnavailable = cart.items.some((item) => item.unavailable);

  return (
    <div className="container cart">
      <header className="cart__header">
        <h1 className="cart__title">Shopping bag</h1>
        <p className="cart__count">
          {cart.itemCount} {cart.itemCount === 1 ? 'item' : 'items'}
        </p>
      </header>

      {syncError && <p className="alert alert--info" role="status" style={{ marginTop: 'var(--space-4)' }}>{syncError}</p>}

      <div className="cart__layout">
        <section aria-label="Items in your bag">
          <ul className="cart__list">
            {cart.items.map((item) => (
              <CartItem key={item.key} item={item} onQuantity={cart.setQuantity} onRemove={cart.removeItem} />
            ))}
          </ul>

          <div className="cart__actions">
            <Link to="/products" className="text-link">
              Continue shopping
            </Link>
            {confirmClear ? (
              <span className="cart__confirm" role="alert">
                Remove everything from your bag?
                <button
                  type="button"
                  className="btn btn--outline btn--sm"
                  onClick={() => {
                    cart.clearCart();
                    setConfirmClear(false);
                  }}
                >
                  Yes, clear bag
                </button>
                <button type="button" className="text-link" onClick={() => setConfirmClear(false)}>
                  Cancel
                </button>
              </span>
            ) : (
              <button type="button" className="text-link" onClick={() => setConfirmClear(true)}>
                Clear bag
              </button>
            )}
          </div>
        </section>

        <CartSummary
          subtotal={cart.subtotal}
          delivery={cart.delivery}
          total={cart.total}
          amountToFreeDelivery={cart.amountToFreeDelivery}
          itemCount={cart.itemCount}
          blocked={hasUnavailable || cart.itemCount === 0}
        />
      </div>
    </div>
  );
}
