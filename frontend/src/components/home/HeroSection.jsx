import { Link } from 'react-router-dom';
import { getImage } from '../../config/images';
import ImageWithFallback from '../common/ImageWithFallback';
import './HeroSection.css';

const women = getImage('hero-women', [480, 720, 1080]);
const men = getImage('hero-men', [480, 720, 1080]);

/** Opening editorial: headline and calls to action beside two campaign photographs. */
export default function HeroSection() {
  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="container hero__inner">
        <div className="hero__copy">
          <h1 id="hero-title" className="hero__title">
            Wear what you mean.
          </h1>
          <p className="hero__text">
            Considered clothing and finishing accessories for men and women, made to be worn on repeat.
          </p>
          <div className="hero__actions">
            <Link to="/shop/women" className="btn btn--primary">
              Shop women
            </Link>
            <Link to="/shop/men" className="btn btn--outline">
              Shop men
            </Link>
          </div>
        </div>

        <div className="hero__media">
          <Link to="/shop/women" className="hero__tile">
            <ImageWithFallback
              className="hero__image"
              src={women.src}
              srcSet={women.srcSet}
              sizes="(min-width: 1024px) 28vw, 46vw"
              alt=""
              label="Women"
              loading="eager"
              fetchPriority="high"
            />
            <span className="hero__caption">The women’s edit</span>
          </Link>
          <Link to="/shop/men" className="hero__tile hero__tile--offset">
            <ImageWithFallback
              className="hero__image"
              src={men.src}
              srcSet={men.srcSet}
              sizes="(min-width: 1024px) 28vw, 46vw"
              alt=""
              label="Men"
              loading="eager"
            />
            <span className="hero__caption">The men’s essentials</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
