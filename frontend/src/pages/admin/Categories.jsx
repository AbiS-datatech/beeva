import { useState } from 'react';
import Field from '../../components/common/Field';
import useApi from '../../hooks/useApi';
import { useToast } from '../../hooks/useToast';
import { errorMessage } from '../../services/apiClient';
import { createCategory, deleteCategory, listCategories, updateCategory } from '../../services/adminService';

const EMPTY = { name: '', section: 'men', description: '' };

export default function Categories() {
  const toast = useToast();
  const { status, data, error, reload } = useApi(listCategories);
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null);
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setFormError('');
    setBusy(true);
    try {
      if (editingId) await updateCategory(editingId, form);
      else await createCategory(form);
      toast.show(editingId ? 'Category updated.' : 'Category added.');
      setForm(EMPTY);
      setEditingId(null);
      reload();
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (category) => {
    try {
      await deleteCategory(category.id);
      toast.show(`Deleted ${category.name}.`);
      reload();
    } catch (err) {
      toast.show(errorMessage(err));
    }
  };

  return (
    <>
      <h1 className="admin__title">Categories</h1>
      <form className="editor" onSubmit={submit} noValidate>
        <h2 style={{ fontSize: 'var(--text-xl)' }}>{editingId ? 'Edit category' : 'Add category'}</h2>
        {formError && <p className="alert alert--error" role="alert">{formError}</p>}
        <div className="form__row form__row--2">
          <Field label="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <Field as="select" label="Section" value={form.section} onChange={(e) => setForm({ ...form, section: e.target.value })}>
            <option value="men">Men</option><option value="women">Women</option><option value="accessories">Accessories</option>
          </Field>
        </div>
        <Field label="Description" value={form.description ?? ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        <div className="editor__actions">
          <button type="submit" className="btn btn--primary btn--sm" disabled={busy}>{editingId ? 'Save changes' : 'Add category'}</button>
          {editingId && <button type="button" className="btn btn--outline btn--sm" onClick={() => { setEditingId(null); setForm(EMPTY); }}>Cancel</button>}
        </div>
      </form>

      {status === 'loading' && <p className="muted" role="status">Loading…</p>}
      {status === 'error' && <p className="alert alert--error" role="alert">{errorMessage(error)}</p>}
      {status === 'success' && (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Name</th><th>Section</th><th>Slug</th><th className="num">Products</th><th>Actions</th></tr></thead>
            <tbody>
              {data.map((category) => (
                <tr key={category.id}>
                  <td>{category.name}</td><td>{category.section}</td><td className="muted">{category.slug}</td><td className="num">{category.productCount}</td>
                  <td className="inline-form">
                    <button type="button" className="text-link" onClick={() => { setEditingId(category.id); setForm({ name: category.name, section: category.section, description: category.description ?? '' }); window.scrollTo(0, 0); }}>Edit</button>
                    <button type="button" className="text-link" disabled={category.productCount > 0} title={category.productCount > 0 ? 'Move or delete its products first' : undefined} onClick={() => remove(category)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
