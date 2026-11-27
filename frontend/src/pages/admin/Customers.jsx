import { useState } from 'react';
import { formatPrice } from '../../config/brand';
import useApi from '../../hooks/useApi';
import { errorMessage } from '../../services/apiClient';
import { listCustomers } from '../../services/adminService';
import { formatDate } from '../account/format';

export default function Customers() {
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const { status, data, error } = useApi(() => listCustomers({ q, page, perPage: 20 }), [q, page]);

  return (
    <>
      <h1 className="admin__title">Customers</h1>
      <div className="admin__filters">
        <input className="input" type="search" placeholder="Search name or email" aria-label="Search customers" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
      </div>
      {status === 'loading' && <p className="muted" role="status">Loading…</p>}
      {status === 'error' && <p className="alert alert--error" role="alert">{errorMessage(error)}</p>}
      {status === 'success' && (
        <>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Joined</th><th className="num">Orders</th><th className="num">Spent</th></tr></thead>
              <tbody>
                {data.data.length === 0 && <tr><td colSpan={6} className="muted">No customers found.</td></tr>}
                {data.data.map((c) => <tr key={c.id}><td>{c.name}</td><td>{c.email}</td><td>{c.phone ?? '—'}</td><td>{formatDate(c.createdAt)}</td><td className="num">{c.orderCount}</td><td className="num">{formatPrice(c.totalSpent)}</td></tr>)}
              </tbody>
            </table>
          </div>
          {data.meta.totalPages > 1 && <div className="pager"><button type="button" className="btn btn--outline btn--sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button><span>Page {data.meta.page} of {data.meta.totalPages}</span><button type="button" className="btn btn--outline btn--sm" disabled={page >= data.meta.totalPages} onClick={() => setPage(page + 1)}>Next</button></div>}
        </>
      )}
    </>
  );
}
