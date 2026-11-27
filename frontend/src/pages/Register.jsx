import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import Field from '../components/common/Field';
import { useAuth } from '../hooks/useAuth';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { useToast } from '../hooks/useToast';
import { ApiError, errorMessage } from '../services/apiClient';
import { safeNext } from '../services/redirect';

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

function validate(form) {
  const errors = {};
  if (form.name.trim().length < 2) errors.name = 'Enter your full name.';
  if (!EMAIL_RE.test(form.email.trim())) errors.email = 'Enter a valid email address.';
  if (form.phone && !/^\+?[0-9][0-9\s-]{8,14}$/.test(form.phone.trim())) errors.phone = 'Enter a valid phone number.';
  if (form.password.length < 8 || !/[A-Za-z]/.test(form.password) || !/[0-9]/.test(form.password)) errors.password = 'Use at least 8 characters with letters and numbers.';
  if (form.confirm !== form.password) errors.confirm = 'Passwords do not match.';
  return errors;
}

export default function Register() {
  useDocumentTitle('Create account');
  const { signUp, isAuthenticated, status } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const next = safeNext(useSearchParams()[0].get('next'));
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  if (status === 'ready' && isAuthenticated && !busy) return <Navigate to={next} replace />;

  const set = (key) => (event) => setForm({ ...form, [key]: event.target.value });

  const submit = async (event) => {
    event.preventDefault();
    setFormError('');
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      const user = await signUp({ name: form.name.trim(), email: form.email.trim(), phone: form.phone.trim(), password: form.password });
      toast.show(`Welcome to BÉEVA, ${user.name.split(' ')[0]}.`);
      navigate(next, { replace: true });
    } catch (err) {
      if (err instanceof ApiError && err.details && typeof err.details === 'object' && err.status === 400) {
        setErrors(Object.fromEntries(Object.keys(err.details).map((key) => [key, err.message])));
      }
      setFormError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <div className="container page-narrow">
      <h1>Create account</h1>
      <p className="muted" style={{ marginBlock: 'var(--space-3) var(--space-6)' }}>Save your wishlist, track orders and check out faster.</p>
      <form className="form" onSubmit={submit} noValidate>
        {formError && <p className="alert alert--error" role="alert">{formError}</p>}
        <Field label="Full name" autoComplete="name" value={form.name} onChange={set('name')} error={errors.name} />
        <Field label="Email" type="email" autoComplete="email" value={form.email} onChange={set('email')} error={errors.email} />
        <Field label="Phone (optional)" type="tel" autoComplete="tel" value={form.phone} onChange={set('phone')} error={errors.phone} />
        <Field label="Password" type="password" autoComplete="new-password" value={form.password} onChange={set('password')} error={errors.password} hint="At least 8 characters, with letters and numbers." />
        <Field label="Confirm password" type="password" autoComplete="new-password" value={form.confirm} onChange={set('confirm')} error={errors.confirm} />
        <button type="submit" className="btn btn--primary" disabled={busy}>{busy ? 'Creating account…' : 'Create account'}</button>
      </form>
      <p className="muted" style={{ marginTop: 'var(--space-6)' }}>
        Already have an account? <Link to="/login" className="text-link">Sign in</Link>
      </p>
    </div>
  );
}
