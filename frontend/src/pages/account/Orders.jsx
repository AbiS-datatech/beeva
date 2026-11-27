import { useState } from 'react';
import { Link } from 'react-router-dom';
import { formatPrice } from '../../config/brand';
import useApi from '../../hooks/useApi';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { errorMessage } from '../../services/apiClient';
import { listOrders } from '../../services/orderService';
import { formatDate } from './format';

export default function Orders() {
  useDocumentTitle('My orders');
  const [page, setPage] = useState(1);
  const { status, data, error, reload } = useApi(() => listOrders({ page, perPage: 8 }), [page]);

  return (
    <div className="container page-wide">
      <h1>My orders</h1>
      {status === 'loading' && <p className="muted" role="status" style={{ marginTop: 'var(--space-6)' }}>Loading your orders…</p>}
      {status === 'error' && (
        <div className="stack" style={{ marginTop: 'var(--space-6)' }}>
          <p className="alert alert--error" role="alert">{errorMessage(error)}</p>
          <button type="button" className="btn btn--outline btn--sm" onClick={reload}>Try again</button>
        </div>
      )}
      {status === 'success' && data.data.length === 0 && (
        <div className="stack" style={{ marginTop: 'var(--space-6)' }}>
          <p className="muted">You have not placed any orders yet.</p>
          <Link to="/products" className="btn btn--primary" style={{ justifySelf: 'start' }}>Start shopping</Link>
        </div>
      )}
      {status === 'success' && data.data.length > 0 && (
        <>
          <ul className="stack" style={{ marginTop: 'var(--space-6)' }}>
            {data.data.map((order) => (
              <li key={order.id} className="card order-row">
                <div>
                  <p><strong>{order.orderNumber}</strong></p>
                  <p className="muted">{formatDate(order.createdAt)} · {order.itemCount} {order.itemCount === 1 ? 'item' : 'items'}</p>
                </div>
                <span className={`pill pill--${order.status}`}>{order.status}</span>
                <p><strong>{formatPrice(order.total)}</strong></p>
                <Link to={`/account/orders/${order.id}`} className="text-link">View order</Link>
              </li>
            ))}
          </ul>
          {data.meta.totalPages > 1 && (
            <div className="pager">
              <button type="button" className="btn btn--outline btn--sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
              <span>Page {data.meta.page} of {data.meta.totalPages}</span>
              <button type="button" className="btn btn--outline btn--sm" disabled={page >= data.meta.totalPages} onClick={() => setPage(page + 1)}>Next</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
