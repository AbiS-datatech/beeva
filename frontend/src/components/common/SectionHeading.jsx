import { Link } from 'react-router-dom';
import './SectionHeading.css';

/** Section title with optional supporting text and a "View all" link. */
export default function SectionHeading({ id, title, text, linkTo, linkLabel = 'View all' }) {
  return (
    <div className="section-heading">
      <div>
        <h2 id={id} className="section-heading__title">
          {title}
        </h2>
        {text && <p className="section-heading__text">{text}</p>}
      </div>
      {linkTo && (
        <Link to={linkTo} className="text-link section-heading__link">
          {linkLabel}
        </Link>
      )}
    </div>
  );
}
