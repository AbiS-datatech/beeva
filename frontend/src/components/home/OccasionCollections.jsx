import { OCCASIONS } from '../../data/homeContent';
import ImageCard from '../common/ImageCard';
import SectionHeading from '../common/SectionHeading';
import './OccasionCollections.css';

/** Occasion-led collections: Wedding, Party, Vacation and Everyday Edit. */
export default function OccasionCollections() {
  return (
    <section className="container home-section" aria-labelledby="occasions-title">
      <SectionHeading
        id="occasions-title"
        title="Dress for the occasion"
        text="Collections built around the moments on your calendar."
      />
      <div className="occasion-grid">
        {OCCASIONS.map((occasion) => (
          <ImageCard
            key={occasion.id}
            to={occasion.to}
            image={occasion.image}
            title={occasion.title}
            text={occasion.text}
            sizes="(min-width: 1024px) 25vw, 50vw"
          />
        ))}
      </div>
    </section>
  );
}
