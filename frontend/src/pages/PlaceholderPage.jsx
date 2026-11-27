import { Link, useParams, useSearchParams } from 'react-router-dom';
import { NAV_SECTIONS } from '../config/navigation';
import useDocumentTitle from '../hooks/useDocumentTitle';
import './PlaceholderPage.css';

// Resolve a URL slug (e.g. "t-shirts") to its menu label, falling back to a tidy version of the slug.
const labelForSlug = (slug) => {
  const labels = NAV_SECTIONS.flatMap((section) => [
    { slug: section.id, label: section.label },
    ...section.groups.flatMap((group) => [
      { slug: group.path.split('/').pop(), label: group.title },
      ...group.links.map((link) => ({ slug: link.path.split('/').pop(), label: link.label })),
    ]),
  ]);
  const match = labels.find((item) => item.slug === slug);
  if (match) return match.label;
  return slug.charAt(0).toUpperCase() + slug.slice(1).replace(/-/g, ' ');
};

/**
 * Temporary page for routes whose real content is built in a later phase.
 * Reads :section / :category and ?q= so navigation can be tested now.
 */
export default function PlaceholderPage({ title, phase }) {
  const { section, category, slug } = useParams();
  const [searchParams] = useSearchParams();
  const query = searchParams.get('q');
  const collection = searchParams.get('collection');

  const slugTitle = (value) =>
    value
      .split('-')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');

  const heading =
    title ??
    (slug ? slugTitle(slug) : [section, category].filter(Boolean).map(labelForSlug).join(' / '));

  useDocumentTitle(heading);

  return (
    <div className="container placeholder">
      <h1 className="placeholder__title">{heading}</h1>
      {query && <p className="placeholder__query">Searching for “{query}”</p>}
      {collection && <p className="placeholder__query">Collection: {slugTitle(collection)}</p>}
      <p className="placeholder__text">This page is built in Phase {phase}.</p>
      <Link to="/" className="btn btn--outline">
        Back to home
      </Link>
    </div>
  );
}
