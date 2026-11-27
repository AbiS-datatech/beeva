import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

/**
 * Hides admin screens from non-admins. This is only a convenience: every /api/admin/* call is
 * independently verified on the server (401 without a token, 403 for customers).
 */
export default function AdminRoute() {
  const { status, isAuthenticated, isAdmin } = useAuth();
  const location = useLocation();

  if (status === 'loading') return <p className="route-loading container" role="status">Checking your session…</p>;
  if (!isAuthenticated) return <Navigate to={`/login?next=${encodeURIComponent(location.pathname)}`} replace />;
  if (!isAdmin) return <Navigate to="/" replace />;
  return <Outlet />;
}
