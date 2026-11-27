import { useState } from 'react';
import StarRating from '../../components/reviews/StarRating';
import useApi from '../../hooks/useApi';
import { useToast } from '../../hooks/useToast';
import { errorMessage } from '../../services/apiClient';
import { deleteReview, listReviews } from '../../services/adminService';
import { formatDate } from '../account/format';

export default function Reviews() {
  const toast = useToast();
  const [page, setPage] = useState(1);
  const { status, data, error, reload } = useApi(() => listReviews({ page, perPage: 20 }), [page]);

  const remove = async (review) => {
    try {
      await deleteReview(review.id);
      toast.show('Review deleted.');
      reload();
    } catch (err) {
      toast.show(errorMessage(err));
    }
  };

  return (
    <>
      <h1 className="admin__title">Reviews</h1>
      {status === 'loading' && <p className="muted" role="status">Loading…</p>}
      {status === 'error' && <p className="alert alert--error" role="alert">{errorMessage(error)}</p>}
      {status === 'success' && (
        <>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Product</th><th>Rating</th><th>Review</th><th>Customer</th><th>Date</th><th>Actions</th></tr></thead>
              <tbody>
                {data.data.length === 0 && <tr><td colSpan={6} className="muted">No reviews yet.</td></tr>}
                {data.data.map((r) => (
                  <tr key={r.id}><td>{r.productName}</td><td><StarRating value={r.rating} size={14} /></td><td>{r.title && <strong>{r.title}. </strong>}{r.comment}</td><td>{r.customerEmail}</td><td>{formatDate(r.createdAt)}</td><td><button type="button" className="text-link" onClick={() => remove(r)}>Delete</button></td></tr>
                ))}
              </tbody>
            </table>
          </div>
          {data.meta.totalPages > 1 && <div className="pager"><button type="button" className="btn btn--outline btn--sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button><span>Page {data.meta.page} of {data.meta.totalPages}</span><button type="button" className="btn btn--outline btn--sm" disabled={page >= data.meta.totalPages} onClick={() => setPage(page + 1)}>Next</button></div>}
        </>
      )}
    </>
  );
}
