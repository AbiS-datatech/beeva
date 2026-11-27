import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import './Admin.css';

const LINKS = [
  ['/admin', 'Dashboard', true], ['/admin/products', 'Products'], ['/admin/categories', 'Categories'],
  ['/admin/orders', 'Orders'], ['/admin/customers', 'Customers'], ['/admin/reviews', 'Reviews'],
];

export default function AdminLayout() {
  useDocumentTitle('Admin');
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="admin">
      <header className="admin__bar">
        <span className="admin__brand">BÉEVA<small>Admin</small></span>
        <nav className="admin__nav" aria-label="Admin">
          {LINKS.map(([to, label, end]) => <NavLink key={to} to={to} end={end}>{label}</NavLink>)}
        </nav>
        <div className="admin__tools">
          <span>{user.name}</span>
          <Link to="/">View store</Link>
          <button type="button" onClick={() => { signOut(); navigate('/'); }}>Sign out</button>
        </div>
      </header>
      <main className="admin__main"><Outlet /></main>
    </div>
  );
}
