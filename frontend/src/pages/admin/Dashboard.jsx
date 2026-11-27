import { Link } from 'react-router-dom';
import { formatPrice } from '../../config/brand';
import useApi from '../../hooks/useApi';
import { errorMessage } from '../../services/apiClient';
import { getStats } from '../../services/adminService';
import { formatDate } from '../account/format';

export default function Dashboard() {
  const { status, data, error, reload } = useApi(getStats);

  if (status === 'loading') return <p className="muted" role="status">Loading dashboard…</p>;
  if (status === 'error') return <div className="stack"><p className="alert alert--error" role="alert">{errorMessage(error)}</p><button type="button" className="btn btn--outline btn--sm" onClick={reload} style={{ justifySelf: 'start' }}>Try again</button></div>;

  const { totals, ordersByStatus, lowStock, lowStockThreshold, lowStockCounts, recentOrders } = data;
  return (
    <>
      <h1 className="admin__title">Dashboard</h1>
      <div className="stat-grid">
        <div className="stat"><p className="stat__value">{totals.products}</p><p className="stat__label">Products</p></div>
        <div className="stat"><p className="stat__value">{totals.customers}</p><p className="stat__label">Customers</p></div>
        <div className="stat"><p className="stat__value">{totals.orders}</p><p className="stat__label">Orders</p></div>
        <div className="stat"><p className="stat__value">{formatPrice(totals.revenue)}</p><p className="stat__label">Revenue (excluding cancelled)</p></div>
        <div className="stat"><p className="stat__value">{formatPrice(totals.deliveredRevenue)}</p><p className="stat__label">Delivered revenue</p></div>
      </div>

      <div className="status-row">
        {Object.entries(ordersByStatus).map(([name, count]) => <span key={name} className={`pill pill--${name}`}>{name}: {count}</span>)}
      </div>

      <section className="admin__section">
        <h2>Recent orders</h2>
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Order</th><th>Customer</th><th>Date</th><th>Status</th><th className="num">Total</th></tr></thead>
            <tbody>
              {recentOrders.length === 0 && <tr><td colSpan={5} className="muted">No orders yet.</td></tr>}
              {recentOrders.map((order) => (
                <tr key={order.id}><td><Link to="/admin/orders" className="text-link">{order.orderNumber}</Link></td><td>{order.customer}</td><td>{formatDate(order.createdAt)}</td><td><span className={`pill pill--${order.status}`}>{order.status}</span></td><td className="num">{formatPrice(order.total)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="admin__section">
        <h2>Low stock (at or below {lowStockThreshold})</h2>
        <p className="muted" style={{ marginBottom: 'var(--space-3)' }}>{lowStockCounts.low} low, {lowStockCounts.soldOut} sold out. Low items are listed first.</p>
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Product</th><th>Size</th><th>Colour</th><th className="num">Stock</th></tr></thead>
            <tbody>
              {lowStock.length === 0 && <tr><td colSpan={4} className="muted">Nothing is running low.</td></tr>}
              {lowStock.map((row) => (
                <tr key={row.variantId}><td><Link to="/admin/products" className="text-link">{row.productName}</Link></td><td>{row.size}</td><td>{row.colour}</td><td className="num"><span className={`pill ${row.stockQty === 0 ? 'pill--Cancelled' : 'pill--low'}`}>{row.stockQty === 0 ? 'Out of stock' : row.stockQty}</span></td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
