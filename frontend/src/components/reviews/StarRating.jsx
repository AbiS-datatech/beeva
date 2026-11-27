import { Star } from 'lucide-react';
import './Reviews.css';

/** Read-only star display, e.g. 4.5 out of 5. */
export default function StarRating({ value, size = 16, label }) {
  const rounded = Math.round(value);
  return (
    <span className="stars" role="img" aria-label={label ?? `Rated ${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Star key={star} size={size} strokeWidth={1.5} fill={star <= rounded ? 'currentColor' : 'none'} aria-hidden="true" />
      ))}
    </span>
  );
}
