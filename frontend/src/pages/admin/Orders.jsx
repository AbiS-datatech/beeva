import { Fragment, useState } from 'react';
import { formatPrice } from '../../config/brand';
import useApi from '../../hooks/useApi';
import { useToast } from '../../hooks/useToast';
import { errorMessage } from '../../services/apiClient';
import { listOrders, updateOrderStatus } from '../../services/adminService';
import { invalidateProductCache } from '../../services/productService';
import { PAYMENT_LABELS, formatDateTime } from '../account/format';

// Mirrors the server's allowed transitions (the server enforces them)
const NEXT = { Pending: ['Confirmed', 'Cancelled'], Confirmed: ['Shipped', 'Cancelled'], Shipped: ['Delivered'], Delivered: [], Cancelled: [] };
const STATUSES = ['Pending', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled'];

function StatusControl({ order, onDone }) {
  const toast = useToast();
  const [next, setNext] = useState('');
  const [busy, setBusy] = useState(false);
  const options = NEXT[order.status];
  if (options.length === 0) return <span className="muted">Final</span>;

  const apply = async () => {
    if (!next) return;
    setBusy(true);
    try {
      await updateOrderStatus(order.id, next);
      if (next === 'Cancelled') invalidateProductCache();
      toast.show(`Order ${order.orderNumber} marked ${next.toLowerCase()}.`);
      setNext('');
      onDone();
    } catch (err) {
      toast.show(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <span className="inline-form">
      <select className="select" aria-label={`New status for ${order.orderNumber}`} value={next} onChange={(e) => setNext(e.target.value)}>
        <option value="">Change to…</option>
        {options.map((status) => <option key={status} value={status}>{status}</option>)}
      </select>
      <button type="button" className="btn btn--outline btn--sm" disabled={!next || busy} onClick={apply}>Update</button>
    </span>
  );
}

export default function Orders() {
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState(null);
  const state = useApi(() => listOrders({ status, q, page, perPage: 15 }), [status, q, page]);

  return (
    <>
      <h1 className="admin__title">Orders</h1>
      <div className="admin__filters">
        <select className="select" aria-label="Filter by status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <input className="input" type="search" placeholder="Order number, name or email" aria-label="Search orders" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
      </div>
      {state.status === 'loading' && <p className="muted" role="status">Loading…</p>}
      {state.status === 'error' && <p className="alert alert--error" role="alert">{errorMessage(state.error)}</p>}
      {state.status === 'success' && (
        <>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Order</th><th>Customer</th><th>Date</th><th>Payment</th><th className="num">Total</th><th>Status</th><th>Update</th></tr></thead>
              <tbody>
                {state.data.data.length === 0 && <tr><td colSpan={7} className="muted">No orders found.</td></tr>}
                {state.data.data.map((order) => (
                  <Fragment key={order.id}>
                    <tr>
                      <td><button type="button" className="text-link" aria-expanded={openId === order.id} onClick={() => setOpenId(openId === order.id ? null : order.id)}>{order.orderNumber}</button></td>
                      <td>{order.customer.name}<br /><span className="muted">{order.customer.email}</span></td>
                      <td>{formatDateTime(order.createdAt)}</td>
                      <td>{PAYMENT_LABELS[order.paymentMethod]}</td>
                      <td className="num">{formatPrice(order.total)}</td>
                      <td><span className={`pill pill--${order.status}`}>{order.status}</span></td>
                      <td><StatusControl order={order} onDone={state.reload} /></td>
                    </tr>
                    {openId === order.id && (
                      <tr><td colSpan={7} className="order-detail">
                        <p><strong>Ship to:</strong> {order.shipping.fullName}, {order.shipping.line1}{order.shipping.line2 ? `, ${order.shipping.line2}` : ''}, {order.shipping.city}, {order.shipping.state} {order.shipping.postalCode} · {order.shipping.phone}</p>
                        <ul>{order.items.map((item) => <li key={item.id}>{item.quantity} × {item.name} ({item.size !== 'One Size' ? `${item.size}, ` : ''}{item.colour}) at {formatPrice(item.unitPrice)}</li>)}</ul>
                        <p className="muted">History: {order.history.map((h) => h.status).join(' → ')}</p>
                      </td></tr>
                    )}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
          {state.data.meta.totalPages > 1 && <div className="pager"><button type="button" className="btn btn--outline btn--sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button><span>Page {state.data.meta.page} of {state.data.meta.totalPages}</span><button type="button" className="btn btn--outline btn--sm" disabled={page >= state.data.meta.totalPages} onClick={() => setPage(page + 1)}>Next</button></div>}
        </>
      )}
    </>
  );
}
