import { useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { formatPrice } from '../../config/brand';
import useApi from '../../hooks/useApi';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { useToast } from '../../hooks/useToast';
import { ApiError, errorMessage } from '../../services/apiClient';
import { invalidateProductCache } from '../../services/productService';
import { cancelOrder, getOrder } from '../../services/orderService';
import { PAYMENT_LABELS, PAYMENT_STATUS_LABELS, formatDateTime } from './format';
import './Orders.css';

export default function OrderDetails() {
  const { id } = useParams();
  const justPlaced = Boolean(useLocation().state?.placed);
  const toast = useToast();
  const { status, data: order, error, reload, setData } = useApi(() => getOrder(id), [id]);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [cancelError, setCancelError] = useState('');
  useDocumentTitle(order ? `Order ${order.orderNumber}` : 'Order');

  const handleCancel = async () => {
    setBusy(true);
    setCancelError('');
    try {
      setData(await cancelOrder(order.id));
      invalidateProductCache();
      setConfirming(false);
      toast.show('Your order has been cancelled and the items returned to stock.');
    } catch (err) {
      setCancelError(errorMessage(err));
      if (err instanceof ApiError && err.status === 409) reload();
    } finally {
      setBusy(false);
    }
  };

  if (status === 'loading') return <p className="route-loading container" role="status">Loading your order…</p>;
  if (status === 'error') {
    return (
      <div className="container page-narrow stack">
        <h1>{error instanceof ApiError && error.status === 404 ? 'Order not found' : 'Could not load this order'}</h1>
        <p className="alert alert--error" role="alert">{errorMessage(error)}</p>
        <Link to="/account/orders" className="btn btn--outline" style={{ justifySelf: 'start' }}>Back to my orders</Link>
      </div>
    );
  }

  const ship = order.shipping;
  return (
    <div className="container page-wide">
      {justPlaced && (
        <div className="alert alert--success order-banner" role="status">
          <strong>Thank you! Your order has been placed.</strong> Keep your order number: {order.orderNumber}.
        </div>
      )}
      <header className="order-head">
        <div>
          <h1 style={{ fontSize: 'var(--text-3xl)' }}>Order {order.orderNumber}</h1>
          <p className="muted">Placed {formatDateTime(order.createdAt)}</p>
        </div>
        <span className={`pill pill--${order.status}`}>{order.status}</span>
      </header>

      <div className="order-layout">
        <section className="stack" aria-label="Items">
          <ul className="card stack">
            {order.items.map((item) => (
              <li key={item.id} className="order-item">
                <div>
                  {item.slug ? <Link to={`/product/${item.slug}`} className="text-link"><strong>{item.name}</strong></Link> : <strong>{item.name}</strong>}
                  <p className="muted">{item.size !== 'One Size' ? `Size ${item.size} · ` : ''}{item.colour} · Qty {item.quantity} × {formatPrice(item.unitPrice)}</p>
                  {order.status === 'Delivered' && item.slug && <Link to={`/product/${item.slug}#reviews`} className="text-link">Write a review</Link>}
                </div>
                <p><strong>{formatPrice(item.lineTotal)}</strong></p>
              </li>
            ))}
          </ul>

          <div className="card">
            <h2 style={{ fontSize: 'var(--text-xl)', marginBottom: 'var(--space-4)' }}>Order status</h2>
            <ol className="timeline">
              {order.history.map((entry, index) => (
                <li key={`${entry.status}-${index}`} className={`timeline__item timeline__item--${entry.status}`}>
                  <p><strong>{entry.status}</strong> <span className="muted">· {formatDateTime(entry.createdAt)}</span></p>
                  {entry.note && <p className="muted">{entry.note}</p>}
                </li>
              ))}
            </ol>
          </div>
        </section>

        <aside className="stack">
          <div className="card stack">
            <h2 style={{ fontSize: 'var(--text-xl)' }}>Summary</h2>
            <dl className="cart-summary__rows">
              <div><dt>Subtotal</dt><dd>{formatPrice(order.subtotal)}</dd></div>
              <div><dt>Delivery</dt><dd>{order.deliveryCharge === 0 ? 'Free' : formatPrice(order.deliveryCharge)}</dd></div>
              <div className="cart-summary__total"><dt>Total</dt><dd>{formatPrice(order.total)}</dd></div>
            </dl>
            <p className="muted">{PAYMENT_LABELS[order.paymentMethod]}<br />{PAYMENT_STATUS_LABELS[order.paymentStatus]}</p>
          </div>
          <div className="card stack">
            <h2 style={{ fontSize: 'var(--text-xl)' }}>Delivering to</h2>
            <address className="muted" style={{ fontStyle: 'normal' }}>
              {ship.fullName}<br />{ship.line1}{ship.line2 ? `, ${ship.line2}` : ''}<br />{ship.city}, {ship.state} {ship.postalCode}<br />{ship.phone}
            </address>
          </div>

          {order.canCancel && (
            <div className="card stack">
              {cancelError && <p className="alert alert--error" role="alert">{cancelError}</p>}
              {confirming ? (
                <>
                  <p>Cancel this order? The items go back into stock.</p>
                  <div className="order-actions">
                    <button type="button" className="btn btn--danger btn--sm" disabled={busy} onClick={handleCancel}>{busy ? 'Cancelling…' : 'Yes, cancel order'}</button>
                    <button type="button" className="btn btn--outline btn--sm" disabled={busy} onClick={() => setConfirming(false)}>Keep order</button>
                  </div>
                </>
              ) : (
                <button type="button" className="btn btn--outline" onClick={() => setConfirming(true)}>Cancel order</button>
              )}
            </div>
          )}
          {order.status === 'Cancelled' && order.cancelReason && <p className="muted">Cancelled: {order.cancelReason}</p>}
          <Link to="/account/orders" className="text-link">Back to my orders</Link>
        </aside>
      </div>
    </div>
  );
}
