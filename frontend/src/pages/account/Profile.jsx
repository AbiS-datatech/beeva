import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Field from '../../components/common/Field';
import { useAuth } from '../../hooks/useAuth';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { useToast } from '../../hooks/useToast';
import { errorMessage } from '../../services/apiClient';

export default function Profile() {
  useDocumentTitle('My account');
  const { user, saveProfile, signOut, isAdmin } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: user.name, phone: user.phone ?? '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    if (form.name.trim().length < 2) {
      setError('Enter your full name.');
      return;
    }
    setBusy(true);
    try {
      await saveProfile({ name: form.name.trim(), phone: form.phone.trim() });
      toast.show('Profile updated.');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = () => {
    signOut();
    navigate('/');
  };

  return (
    <div className="container page-narrow">
      <h1>My account</h1>
      <p className="muted" style={{ marginBlock: 'var(--space-3) var(--space-6)' }}>{user.email}</p>

      <div className="stack">
        <div className="card stack">
          <h2 style={{ fontSize: 'var(--text-xl)' }}>Your details</h2>
          <form className="form" onSubmit={submit} noValidate>
            {error && <p className="alert alert--error" role="alert">{error}</p>}
            <Field label="Full name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <Field label="Phone" type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            <button type="submit" className="btn btn--primary" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button>
          </form>
        </div>

        <div className="card stack">
          <Link to="/account/orders" className="text-link">My orders</Link>
          <Link to="/wishlist" className="text-link">My wishlist</Link>
          {isAdmin && <Link to="/admin" className="text-link">Admin dashboard</Link>}
        </div>

        <button type="button" className="btn btn--outline" onClick={handleSignOut}>Sign out</button>
      </div>
    </div>
  );
}
