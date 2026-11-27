import { useState } from 'react';
import Field from '../../components/common/Field';
import { formatPrice } from '../../config/brand';
import useApi from '../../hooks/useApi';
import { useToast } from '../../hooks/useToast';
import { errorMessage } from '../../services/apiClient';
import {
  addVariant, createProduct, deleteProduct, deleteVariant, getProduct, listCategories, listCollections,
  listProducts, setVariantStock, updateProduct,
} from '../../services/adminService';

const FAMILIES = ['Black', 'White', 'Grey', 'Brown', 'Beige', 'Red', 'Blue', 'Green', 'Yellow', 'Gold', 'Silver', 'Pink', 'Multi'];
const BLANK_VARIANT = { size: 'One Size', colourName: '', colourHex: '#999999', colourFamily: 'Multi', stockQty: 0 };
const BLANK_PRODUCT = { name: '', categoryId: '', price: '', originalPrice: '', description: '', audience: [], collections: [], keywords: '', imageUrl: '', isNew: false, isBestSeller: false, isActive: true };

function VariantFields({ value, onChange }) {
  const set = (key) => (event) => onChange({ ...value, [key]: event.target.value });
  return (
    <>
      <Field label="Size" value={value.size} onChange={set('size')} hint="Use One Size for accessories" />
      <Field label="Colour" value={value.colourName} onChange={set('colourName')} />
      <Field label="Hex" type="color" value={value.colourHex} onChange={set('colourHex')} />
      <Field as="select" label="Family" value={value.colourFamily} onChange={set('colourFamily')}>{FAMILIES.map((f) => <option key={f}>{f}</option>)}</Field>
      <Field label="Stock" type="number" min="0" value={value.stockQty} onChange={set('stockQty')} />
    </>
  );
}

/** Existing variant: edit stock inline (PATCH), or delete. */
function ExistingVariant({ variant, lowAt, onChanged }) {
  const toast = useToast();
  const [stock, setStock] = useState(variant.stockQty);
  const [busy, setBusy] = useState(false);
  const act = async (fn, message) => {
    setBusy(true);
    try {
      const result = await fn();
      toast.show(message);
      onChanged(result);
    } catch (err) {
      toast.show(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="variant-row">
      <span><strong>{variant.size}</strong> · {variant.colourName} <span className="muted">({variant.colourFamily})</span></span>
      <span className="inline-form">
        <input className="input input--stock" type="number" min="0" aria-label={`Stock for ${variant.size} ${variant.colourName}`} value={stock} onChange={(e) => setStock(e.target.value)} />
        <button type="button" className="btn btn--outline btn--sm" disabled={busy || String(stock) === String(variant.stockQty)} onClick={() => act(() => setVariantStock(variant.id, Number(stock)), 'Stock updated.').then(() => onChanged())}>Save</button>
        {variant.stockQty <= lowAt && <span className={`pill ${variant.stockQty === 0 ? 'pill--Cancelled' : 'pill--low'}`}>{variant.stockQty === 0 ? 'Out of stock' : 'Low stock'}</span>}
      </span>
      <button type="button" className="text-link" disabled={busy} onClick={() => act(() => deleteVariant(variant.id), 'Variant removed.')}>Remove</button>
    </div>
  );
}

function Editor({ productId, categories, collections, onClose, onSaved }) {
  const toast = useToast();
  const editing = productId !== 'new';
  const { status, data: loaded, error, reload } = useApi(() => (editing ? getProduct(productId) : Promise.resolve(null)), [productId]);
  const [form, setForm] = useState(null);
  const [variants, setVariants] = useState([{ ...BLANK_VARIANT }]);
  const [newVariant, setNewVariant] = useState({ ...BLANK_VARIANT });
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  // Initialise the form once the product has loaded
  const current = form ?? (status === 'success' ? (loaded ? {
    name: loaded.name, categoryId: loaded.categoryId, price: loaded.price, originalPrice: loaded.originalPrice ?? '', description: loaded.description,
    audience: loaded.audience, collections: loaded.collections, keywords: loaded.keywords.join(', '), imageUrl: loaded.images[0]?.url ?? '',
    isNew: loaded.isNew, isBestSeller: loaded.isBestSeller, isActive: loaded.isActive,
  } : BLANK_PRODUCT) : null);

  if (status === 'loading') return <p className="muted" role="status">Loading product…</p>;
  if (status === 'error') return <p className="alert alert--error" role="alert">{errorMessage(error)}</p>;

  const update = (changes) => setForm({ ...current, ...changes });
  const toggleIn = (key, value) => update({ [key]: current[key].includes(value) ? current[key].filter((v) => v !== value) : [...current[key], value] });
  const lowAt = 5;

  const payload = () => ({
    name: current.name, categoryId: Number(current.categoryId), price: current.price, originalPrice: current.originalPrice === '' ? null : current.originalPrice,
    description: current.description, audience: current.audience, collections: current.collections,
    keywords: current.keywords.split(',').map((k) => k.trim()).filter(Boolean), imageUrl: current.imageUrl || null,
    isNew: current.isNew, isBestSeller: current.isBestSeller, isActive: current.isActive,
  });

  const submit = async (event) => {
    event.preventDefault();
    setFormError('');
    setBusy(true);
    try {
      if (editing) await updateProduct(productId, payload());
      else await createProduct({ ...payload(), variants: variants.map((v) => ({ ...v, stockQty: Number(v.stockQty) })) });
      toast.show(editing ? 'Product updated.' : 'Product created.');
      onSaved();
    } catch (err) {
      setFormError(errorMessage(err));
      setBusy(false);
    }
  };

  const addNewVariant = async () => {
    try {
      await addVariant(productId, { ...newVariant, stockQty: Number(newVariant.stockQty) });
      toast.show('Variant added.');
      setNewVariant({ ...BLANK_VARIANT });
      reload();
    } catch (err) {
      toast.show(errorMessage(err));
    }
  };

  return (
    <form className="editor" onSubmit={submit} noValidate>
      <h2 style={{ fontSize: 'var(--text-xl)' }}>{editing ? `Edit ${loaded.name}` : 'Add product'}</h2>
      {formError && <p className="alert alert--error" role="alert">{formError}</p>}

      <div className="form__row form__row--2">
        <Field label="Name" value={current.name} onChange={(e) => update({ name: e.target.value })} />
        <Field as="select" label="Category" value={current.categoryId} onChange={(e) => update({ categoryId: e.target.value })}>
          <option value="">Choose…</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.section} / {c.name}</option>)}
        </Field>
      </div>
      <div className="form__row form__row--2">
        <Field label="Price (₹)" type="number" min="1" step="0.01" value={current.price} onChange={(e) => update({ price: e.target.value })} />
        <Field label="Original price (₹, if discounted)" type="number" min="1" step="0.01" value={current.originalPrice} onChange={(e) => update({ originalPrice: e.target.value })} />
      </div>
      <Field as="textarea" label="Description" value={current.description} onChange={(e) => update({ description: e.target.value })} />
      <Field label="Image URL" type="url" placeholder="https://…" value={current.imageUrl} onChange={(e) => update({ imageUrl: e.target.value })} />
      <Field label="Keywords (comma separated)" value={current.keywords} onChange={(e) => update({ keywords: e.target.value })} />

      <fieldset className="editor__checks"><legend className="field__label">Audience</legend>
        {['men', 'women'].map((a) => <label key={a} className="checkbox"><input type="checkbox" checked={current.audience.includes(a)} onChange={() => toggleIn('audience', a)} /> {a}</label>)}
      </fieldset>
      <fieldset className="editor__checks"><legend className="field__label">Collections</legend>
        {collections.map((c) => <label key={c.slug} className="checkbox"><input type="checkbox" checked={current.collections.includes(c.slug)} onChange={() => toggleIn('collections', c.slug)} /> {c.name}</label>)}
      </fieldset>
      <div className="editor__checks">
        <label className="checkbox"><input type="checkbox" checked={current.isNew} onChange={(e) => update({ isNew: e.target.checked })} /> New arrival</label>
        <label className="checkbox"><input type="checkbox" checked={current.isBestSeller} onChange={(e) => update({ isBestSeller: e.target.checked })} /> Best seller</label>
        <label className="checkbox"><input type="checkbox" checked={current.isActive} onChange={(e) => update({ isActive: e.target.checked })} /> Visible in store</label>
      </div>

      <section className="variant-grid" aria-label="Sizes, colours and stock">
        <h3 style={{ fontSize: 'var(--text-lg)' }}>Sizes, colours and stock</h3>
        {editing ? (
          <>
            {loaded.variantDetails.map((v) => <ExistingVariant key={v.id} variant={v} lowAt={lowAt} onChanged={reload} />)}
            <p className="field__label">Add a variant</p>
            <div className="variant-row"><VariantFields value={newVariant} onChange={setNewVariant} /><button type="button" className="btn btn--outline btn--sm" onClick={addNewVariant}>Add variant</button></div>
          </>
        ) : (
          <>
            {variants.map((v, index) => (
              <div key={index} className="variant-row">
                <VariantFields value={v} onChange={(next) => setVariants(variants.map((row, i) => (i === index ? next : row)))} />
                {variants.length > 1 && <button type="button" className="text-link" onClick={() => setVariants(variants.filter((_, i) => i !== index))}>Remove</button>}
              </div>
            ))}
            <button type="button" className="btn btn--outline btn--sm" style={{ justifySelf: 'start' }} onClick={() => setVariants([...variants, { ...BLANK_VARIANT }])}>Add another variant</button>
          </>
        )}
      </section>

      <div className="editor__actions">
        <button type="submit" className="btn btn--primary" disabled={busy}>{busy ? 'Saving…' : editing ? 'Save product' : 'Create product'}</button>
        <button type="button" className="btn btn--outline" onClick={onClose}>Close</button>
      </div>
    </form>
  );
}

export default function Products() {
  const toast = useToast();
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState(null); // null | 'new' | product id
  const [confirmId, setConfirmId] = useState(null);
  const list = useApi(() => listProducts({ q, page, perPage: 15 }), [q, page]);
  const meta = useApi(() => Promise.all([listCategories(), listCollections()]), []);

  const remove = async (product) => {
    try {
      await deleteProduct(product.id);
      toast.show(`Deleted ${product.name}.`);
      setConfirmId(null);
      list.reload();
    } catch (err) {
      toast.show(errorMessage(err));
    }
  };

  const [categories, collections] = meta.data ?? [[], []];

  return (
    <>
      <div className="admin__head">
        <h1 className="admin__title">Products</h1>
        <button type="button" className="btn btn--primary btn--sm" onClick={() => setEditing('new')} disabled={meta.status !== 'success'}>Add product</button>
      </div>

      {editing !== null && meta.status === 'success' && (
        <Editor key={editing} productId={editing} categories={categories} collections={collections} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); list.reload(); }} />
      )}

      <div className="admin__filters">
        <input className="input" type="search" placeholder="Search products" aria-label="Search products" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
      </div>

      {list.status === 'loading' && <p className="muted" role="status">Loading…</p>}
      {list.status === 'error' && <p className="alert alert--error" role="alert">{errorMessage(list.error)}</p>}
      {list.status === 'success' && (
        <>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Product</th><th>Category</th><th className="num">Price</th><th className="num">Stock</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                {list.data.data.length === 0 && <tr><td colSpan={6} className="muted">No products found.</td></tr>}
                {list.data.data.map((p) => {
                  const low = p.variants.some((v) => v.stock <= 5);
                  return (
                    <tr key={p.id}>
                      <td><strong>{p.name}</strong></td><td>{p.section} / {p.categoryName}</td><td className="num">{formatPrice(p.price)}</td>
                      <td className="num">{p.stock} {p.stock === 0 ? <span className="pill pill--Cancelled">Out</span> : low && <span className="pill pill--low">Low variant</span>}</td>
                      <td>{p.isActive ? 'Visible' : <span className="pill">Hidden</span>}</td>
                      <td className="inline-form">
                        <button type="button" className="text-link" onClick={() => { setEditing(p.id); window.scrollTo(0, 0); }}>Edit</button>
                        {confirmId === p.id ? (
                          <><button type="button" className="text-link" onClick={() => remove(p)}>Confirm delete</button><button type="button" className="text-link" onClick={() => setConfirmId(null)}>Cancel</button></>
                        ) : <button type="button" className="text-link" onClick={() => setConfirmId(p.id)}>Delete</button>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {list.data.meta.totalPages > 1 && <div className="pager"><button type="button" className="btn btn--outline btn--sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button><span>Page {list.data.meta.page} of {list.data.meta.totalPages}</span><button type="button" className="btn btn--outline btn--sm" disabled={page >= list.data.meta.totalPages} onClick={() => setPage(page + 1)}>Next</button></div>}
        </>
      )}
    </>
  );
}
