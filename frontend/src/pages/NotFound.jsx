import { Link } from 'react-router-dom';
import useDocumentTitle from '../hooks/useDocumentTitle';
import './PlaceholderPage.css';

export default function NotFound() {
  useDocumentTitle('Page not found');

  return (
    <div className="container placeholder">
      <h1 className="placeholder__title">Page not found</h1>
      <p className="placeholder__text">
        The page you are looking for has moved or does not exist.
      </p>
      <Link to="/" className="btn btn--primary">
        Back to home
      </Link>
    </div>
  );
}
