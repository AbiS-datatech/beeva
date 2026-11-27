import { Link } from 'react-router-dom';
import { BRAND } from '../../config/brand';
import './Logo.css';

/** BÉEVA wordmark. `variant="light"` is for dark backgrounds. */
export default function Logo({ variant = 'default', className = '', onClick }) {
  return (
    <Link
      to="/"
      className={`logo logo--${variant} ${className}`.trim()}
      aria-label={`${BRAND.name}, home`}
      onClick={onClick}
    >
      {BRAND.name}
    </Link>
  );
}
