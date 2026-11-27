import { useState } from 'react';
import './ImageWithFallback.css';

/**
 * <img> that never leaves a broken-image icon: if the source is missing or
 * fails to load it shows a tonal placeholder with a label instead.
 * Pass alt="" for decorative images (for example inside a labelled link).
 */
export default function ImageWithFallback({
  src,
  srcSet,
  sizes,
  alt = '',
  label,
  className = '',
  loading = 'lazy',
  fetchPriority,
}) {
  const [failedSrc, setFailedSrc] = useState(null);

  if (!src || failedSrc === src) {
    return (
      <div
        className={`img-fallback ${className}`.trim()}
        {...(alt ? { role: 'img', 'aria-label': alt } : { 'aria-hidden': 'true' })}
      >
        {label && <span className="img-fallback__label">{label}</span>}
      </div>
    );
  }

  return (
    <img
      className={className}
      src={src}
      srcSet={srcSet}
      sizes={sizes}
      alt={alt}
      loading={loading}
      fetchPriority={fetchPriority}
      decoding="async"
      onError={() => setFailedSrc(src)}
    />
  );
}
