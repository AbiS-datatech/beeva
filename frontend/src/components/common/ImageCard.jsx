import { Link } from 'react-router-dom';
import ImageWithFallback from './ImageWithFallback';
import './ImageCard.css';

/** Photographic link card with the title set over a soft shade at the bottom. */
export default function ImageCard({ to, image, title, text, sizes, className = '' }) {
  return (
    <Link to={to} className={`image-card ${className}`.trim()}>
      <ImageWithFallback
        className="image-card__image"
        src={image.src}
        srcSet={image.srcSet}
        sizes={sizes}
        alt=""
        label={title}
      />
      <span className="image-card__body">
        <span className="image-card__title">{title}</span>
        {text && <span className="image-card__text">{text}</span>}
      </span>
    </Link>
  );
}
