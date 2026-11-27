import { useState } from 'react';
import { Star } from 'lucide-react';
import Field from '../common/Field';
import { useToast } from '../../hooks/useToast';
import { errorMessage } from '../../services/apiClient';
import { createReview, updateReview } from '../../services/reviewService';
import './Reviews.css';

/** Create a review, or edit `existing`. Only shown to customers with a delivered order (the server enforces this too). */
export default function ReviewForm({ productId, existing, onSaved, onCancel }) {
  const toast = useToast();
  const [rating, setRating] = useState(existing?.rating ?? 0);
  const [title, setTitle] = useState(existing?.title ?? '');
  const [comment, setComment] = useState(existing?.comment ?? '');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    if (rating < 1) {
      setError('Choose a star rating.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const body = { rating, title: title.trim() || null, comment: comment.trim() || null };
      if (existing) await updateReview(existing.id, body);
      else await createReview(productId, body);
      toast.show(existing ? 'Your review was updated.' : 'Thank you for your review.');
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <form className="form review-form" onSubmit={submit} noValidate>
      <h3 className="review-form__title">{existing ? 'Edit your review' : 'Write a review'}</h3>
      {error && <p className="alert alert--error" role="alert">{error}</p>}
      <fieldset className="review-form__rating">
        <legend className="field__label">Your rating</legend>
        <div className="review-form__stars">
          {[1, 2, 3, 4, 5].map((star) => (
            <label key={star} className={star <= rating ? 'is-on' : ''}>
              <input type="radio" name="rating" value={star} checked={rating === star} onChange={() => setRating(star)} />
              <Star size={26} strokeWidth={1.5} fill={star <= rating ? 'currentColor' : 'none'} aria-hidden="true" />
              <span className="sr-only">{star} {star === 1 ? 'star' : 'stars'}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <Field label="Title (optional)" maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} />
      <Field as="textarea" label="Your review (optional)" maxLength={2000} value={comment} onChange={(e) => setComment(e.target.value)} />
      <div className="review-form__actions">
        <button type="submit" className="btn btn--primary btn--sm" disabled={busy}>{busy ? 'Saving…' : existing ? 'Save changes' : 'Submit review'}</button>
        {onCancel && <button type="button" className="btn btn--outline btn--sm" onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  );
}
