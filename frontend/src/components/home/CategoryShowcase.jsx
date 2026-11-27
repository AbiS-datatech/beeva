import { CATEGORY_CARDS } from '../../data/homeContent';
import ImageCard from '../common/ImageCard';
import SectionHeading from '../common/SectionHeading';
import './CategoryShowcase.css';

/** Shop by category: Men, Women and Accessories. */
export default function CategoryShowcase() {
  return (
    <section className="container home-section" aria-labelledby="category-title">
      <SectionHeading id="category-title" title="Shop by category" />
      <div className="category-grid">
        {CATEGORY_CARDS.map((card) => (
          <ImageCard
            key={card.id}
            to={card.to}
            image={card.image}
            title={card.title}
            text={card.text}
            sizes="(min-width: 768px) 33vw, 100vw"
            className="category-grid__card"
          />
        ))}
      </div>
    </section>
  );
}
