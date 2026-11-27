import { Link } from 'react-router-dom';
import { ACCESSORY_TILES } from '../../data/homeContent';
import ImageWithFallback from '../common/ImageWithFallback';
import SectionHeading from '../common/SectionHeading';
import './AccessoriesShowcase.css';

/** Six accessory categories as square photographic tiles with captions beneath. */
export default function AccessoriesShowcase() {
  return (
    <section className="container home-section" aria-labelledby="accessories-title">
      <SectionHeading
        id="accessories-title"
        title="Shop accessories"
        text="The finishing touches that complete an outfit."
        linkTo="/shop/accessories"
      />
      <ul className="accessory-grid">
        {ACCESSORY_TILES.map((tile) => (
          <li key={tile.id}>
            <Link to={tile.to} className="accessory-tile">
              <span className="accessory-tile__media">
                <ImageWithFallback
                  className="accessory-tile__image"
                  src={tile.image.src}
                  srcSet={tile.image.srcSet}
                  sizes="(min-width: 1024px) 16vw, (min-width: 640px) 30vw, 46vw"
                  alt=""
                  label={tile.label}
                />
              </span>
              <span className="accessory-tile__label">{tile.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
