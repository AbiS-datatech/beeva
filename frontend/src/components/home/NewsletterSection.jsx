import { BRAND } from '../../config/brand';
import NewsletterForm from '../common/NewsletterForm';
import './NewsletterSection.css';

/** Homepage newsletter band. Reuses the shared NewsletterForm (validation only for now). */
export default function NewsletterSection() {
  return (
    <section className="newsletter-band" aria-labelledby="newsletter-title">
      <div className="container newsletter-band__inner">
        <div>
          <h2 id="newsletter-title" className="newsletter-band__title">
            Join the {BRAND.name} list
          </h2>
          <p className="newsletter-band__text">
            New arrivals, styling notes and early access to sales, sent occasionally.
          </p>
        </div>
        <NewsletterForm tone="light" />
      </div>
    </section>
  );
}
