import { Link } from 'react-router-dom';
import { PROMO } from '../../data/homeContent';
import ImageWithFallback from '../common/ImageWithFallback';
import './PromoBanner.css';

/** Seasonal campaign banner: restrained copy beside a single photograph. */
export default function PromoBanner() {
  return (
    <section className="container home-section" aria-labelledby="promo-title">
      <div className="promo">
        <div className="promo__copy">
          <h2 id="promo-title" className="promo__title">
            {PROMO.title}
          </h2>
          <p className="promo__text">{PROMO.text}</p>
          <Link to={PROMO.to} className="btn btn--light">
            {PROMO.cta}
          </Link>
        </div>
        <div className="promo__media">
          <ImageWithFallback
            className="promo__image"
            src={PROMO.image.src}
            srcSet={PROMO.image.srcSet}
            sizes="(min-width: 768px) 50vw, 100vw"
            alt={PROMO.image.alt}
            label={PROMO.title}
          />
        </div>
      </div>
    </section>
  );
}
