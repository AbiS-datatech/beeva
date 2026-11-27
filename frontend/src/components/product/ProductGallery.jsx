import { useState } from 'react';
import ImageWithFallback from '../common/ImageWithFallback';
import './ProductGallery.css';

/**
 * Main image with thumbnails. Each product currently has one photograph, so the
 * second view is a close-up crop of it; real extra photos arrive with the
 * product_images table in Phase 5 and drop straight into `views`.
 */
export default function ProductGallery({ product }) {
  const views = [
    { id: 'front', label: 'Full view', image: product.image, zoom: false },
    { id: 'detail', label: 'Detail view', image: product.image, zoom: true },
  ];
  const [activeId, setActiveId] = useState('front');
  const active = views.find((view) => view.id === activeId) ?? views[0];

  return (
    <div className="gallery">
      <div className="gallery__stage">
        <ImageWithFallback
          key={active.id}
          className={`gallery__image${active.zoom ? ' gallery__image--zoom' : ''}`}
          src={active.image.src}
          srcSet={active.image.srcSet}
          sizes="(min-width: 1024px) 45vw, 100vw"
          alt={`${product.name}, ${active.label.toLowerCase()}`}
          label={product.name}
          loading="eager"
        />
      </div>

      <ul className="gallery__thumbs" aria-label="Product views">
        {views.map((view) => (
          <li key={view.id}>
            <button
              type="button"
              className="gallery__thumb"
              aria-pressed={view.id === activeId}
              aria-label={view.label}
              onClick={() => setActiveId(view.id)}
            >
              <ImageWithFallback
                className={`gallery__thumb-image${view.zoom ? ' gallery__image--zoom' : ''}`}
                src={view.image.src}
                alt=""
                label=""
              />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
