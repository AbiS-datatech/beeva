import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { BadgeCheck } from 'lucide-react';
import useApi from '../../hooks/useApi';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { errorMessage } from '../../services/apiClient';
import { deleteReview, getReviews } from '../../services/reviewService';
import StarRating from './StarRating';
import ReviewForm from './ReviewForm';
import './Reviews.css';

const formatDate = (iso) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

/** Rating summary, breakdown, review list and the review form for one product. */
export default function ReviewsSection({ product, onChanged }) {
  const { isAuthenticated, token } = useAuth();
  const toast = useToast();
  const location = useLocation();
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState(false);
  const { status, data, error, reload } = useApi(() => getReviews(product.id, { page, perPage: 5 }), [product.id, page, token]);

  const refresh = () => {
    setEditing(false);
    reload();
    onChanged?.();
  };

  const remove = async (review) => {
    try {
      await deleteReview(review.id);
      toast.show('Your review was deleted.');
      refresh();
    } catch (err) {
      toast.show(errorMessage(err));
    }
  };

  const summary = data?.data.summary;
  const viewer = data?.data.viewer;
  const mine = data?.data.reviews.find((review) => review.isMine);

  return (
    <section id="reviews" className="reviews" aria-labelledby="reviews-title">
      <h2 id="reviews-title" className="reviews__title">Customer reviews</h2>

      {status === 'loading' && <p className="muted" role="status">Loading reviews…</p>}
      {status === 'error' && (
        <div className="stack">
          <p className="alert alert--error" role="alert">{errorMessage(error)}</p>
          <button type="button" className="btn btn--outline btn--sm" onClick={reload} style={{ justifySelf: 'start' }}>Try again</button>
        </div>
      )}

      {status === 'success' && (
        <div className="reviews__layout">
          <div className="reviews__summary">
            {summary.count > 0 ? (
              <>
                <p className="reviews__average">{summary.average.toFixed(1)}</p>
                <StarRating value={summary.average} size={20} />
                <p className="muted">Based on {summary.count} {summary.count === 1 ? 'review' : 'reviews'}</p>
                <ul className="reviews__breakdown">
                  {[5, 4, 3, 2, 1].map((star) => (
                    <li key={star}>
                      <span>{star} star</span>
                      <span className="reviews__bar"><span style={{ width: `${(summary.breakdown[star] / summary.count) * 100}%` }} /></span>
                      <span>{summary.breakdown[star]}</span>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="muted">No reviews yet.</p>
            )}

            <div className="reviews__cta">
              {!isAuthenticated && <p className="muted"><Link to={`/login?next=${encodeURIComponent(location.pathname)}`} className="text-link">Sign in</Link> to review products you have received.</p>}
              {isAuthenticated && viewer.canReview && !editing && <button type="button" className="btn btn--outline btn--sm" onClick={() => setEditing(true)}>Write a review</button>}
              {isAuthenticated && !viewer.canReview && !viewer.hasReviewed && <p className="muted">You can review this product once an order containing it has been delivered.</p>}
            </div>
          </div>

          <div className="reviews__list">
            {editing && !mine && <ReviewForm productId={product.id} onSaved={refresh} onCancel={() => setEditing(false)} />}
            {data.data.reviews.map((review) => (
              <article key={review.id} className="review">
                {editing && review.isMine ? (
                  <ReviewForm productId={product.id} existing={review} onSaved={refresh} onCancel={() => setEditing(false)} />
                ) : (
                  <>
                    <div className="review__head">
                      <StarRating value={review.rating} />
                      {review.verifiedPurchase && <span className="review__badge"><BadgeCheck size={14} strokeWidth={1.75} aria-hidden="true" /> Verified purchase</span>}
                    </div>
                    {review.title && <h3 className="review__title">{review.title}</h3>}
                    {review.comment && <p>{review.comment}</p>}
                    <p className="muted review__meta">{review.author} · {formatDate(review.createdAt)}</p>
                    {review.isMine && (
                      <p className="review__actions">
                        <button type="button" className="text-link" onClick={() => setEditing(true)}>Edit</button>
                        <button type="button" className="text-link" onClick={() => remove(review)}>Delete</button>
                      </p>
                    )}
                  </>
                )}
              </article>
            ))}
            {data.meta.totalPages > 1 && (
              <div className="pager">
                <button type="button" className="btn btn--outline btn--sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
                <span>Page {data.meta.page} of {data.meta.totalPages}</span>
                <button type="button" className="btn btn--outline btn--sm" disabled={page >= data.meta.totalPages} onClick={() => setPage(page + 1)}>Next</button>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
