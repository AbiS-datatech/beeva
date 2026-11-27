import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import Field from '../components/common/Field';
import { useAuth } from '../hooks/useAuth';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { useToast } from '../hooks/useToast';
import { errorMessage } from '../services/apiClient';
import { safeNext } from '../services/redirect';

export default function Login() {
  useDocumentTitle('Sign in');
  const { signIn, isAuthenticated, status } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = safeNext(params.get('next'));
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (status === 'ready' && isAuthenticated && !busy) return <Navigate to={next} replace />;

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    if (!form.email.trim() || !form.password) {
      setError('Enter your email and password.');
      return;
    }
    setBusy(true);
    try {
      const user = await signIn({ email: form.email.trim(), password: form.password });
      toast.show(`Welcome back, ${user.name.split(' ')[0]}.`);
      navigate(next, { replace: true });
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <div className="container page-narrow">
      <h1>Sign in</h1>
      <p className="muted" style={{ marginBlock: 'var(--space-3) var(--space-6)' }}>Welcome back to BÉEVA.</p>
      <form className="form" onSubmit={submit} noValidate>
        {error && <p className="alert alert--error" role="alert">{error}</p>}
        <Field label="Email" type="email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <Field label="Password" type="password" autoComplete="current-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        <button type="submit" className="btn btn--primary" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
      <p className="muted" style={{ marginTop: 'var(--space-6)' }}>
        New to BÉEVA? <Link to={`/register${next !== '/' ? `?next=${encodeURIComponent(next)}` : ''}`} className="text-link">Create an account</Link>
      </p>
    </div>
  );
}
