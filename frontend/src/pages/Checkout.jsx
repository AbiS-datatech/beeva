import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Field from '../components/common/Field';
import ImageWithFallback from '../components/common/ImageWithFallback';
import { BRAND, formatPrice } from '../config/brand';
import { useAuth } from '../hooks/useAuth';
import { useCart } from '../hooks/useCart';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { useToast } from '../hooks/useToast';
import { ApiError, errorMessage } from '../services/apiClient';
import { listAddresses } from '../services/authService';
import { placeOrder, validateCart } from '../services/orderService';
import './Checkout.css';

const PIN_RE = /^[1-9][0-9]{5}$/;
const PHONE_RE = /^\+?[0-9][0-9\s-]{8,14}$/;
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

function validate(form) {
  const e = {};
  if (form.fullName.trim().length < 2) e.fullName = 'Enter the recipient’s full name.';
  if (!PHONE_RE.test(form.phone.trim())) e.phone = 'Enter a valid phone number.';
  if (form.email.trim() && !EMAIL_RE.test(form.email.trim())) e.email = 'Enter a valid email address.';
  if (form.line1.trim().length < 3) e.line1 = 'Enter the delivery address.';
  if (!form.city.trim()) e.city = 'Enter the city.';
  if (!form.state.trim()) e.state = 'Enter the state.';
  if (!PIN_RE.test(form.postalCode.trim())) e.postalCode = 'Enter a valid 6-digit PIN code.';
  return e;
}

export default function Checkout() {
  useDocumentTitle('Checkout');
  const { user } = useAuth();
  const cart = useCart();
  const { applyServerValidation, clearCart } = cart;
  const toast = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState({ fullName: user.name, phone: user.phone ?? '', email: user.email, line1: '', line2: '', city: '', state: '', postalCode: '', saveAddress: false });
  const [payment, setPayment] = useState('cod');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const [summary, setSummary] = useState({ status: 'loading', data: null, error: '' });
  const placed = useRef(false);
  const itemsRef = useRef(cart.items);
  const hasItems = cart.items.length > 0;

  useEffect(() => {
    itemsRef.current = cart.items;
  }, [cart.items]);

  // Server-side re-pricing and stock check for the order summary
  const refresh = async () => {
    try {
      const result = await validateCart(itemsRef.current);
      applyServerValidation(result.items);
      setSummary({ status: 'ready', data: result, error: '' });
    } catch (error) {
      setSummary({ status: 'error', data: null, error: errorMessage(error) });
    }
  };

  useEffect(() => {
    if (!hasItems || placed.current) return;
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasItems]);

  // Prefill from the most recent saved address, once
  useEffect(() => {
    let cancelled = false;
    listAddresses()
      .then((addresses) => {
        const last = addresses[0];
        if (last && !cancelled) {
          setForm((current) => (current.line1 ? current : { ...current, fullName: last.fullName, phone: last.phone, line1: last.line1, line2: last.line2 ?? '', city: last.city, state: last.state, postalCode: last.postalCode }));
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  if (!hasItems && !placed.current) {
    return (
      <div className="container page-narrow">
        <h1>Your bag is empty</h1>
        <p className="muted" style={{ marginBlock: 'var(--space-3) var(--space-6)' }}>Add something to your bag before checking out.</p>
        <Link to="/products" className="btn btn--primary">Continue shopping</Link>
      </div>
    );
  }

  const set = (key) => (event) => setForm({ ...form, [key]: event.target.value });
  const result = summary.data;
  const problems = result ? result.items.filter((line) => line.issues.length > 0) : [];
  const blocked = summary.status !== 'ready' || problems.length > 0;

  const submit = async (event) => {
    event.preventDefault();
    setFormError('');
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length) {
      setFormError('Please correct the highlighted fields.');
      return;
    }
    setBusy(true);
    try {
      const order = await placeOrder({
        items: cart.items,
        paymentMethod: payment,
        saveAddress: form.saveAddress,
        shipping: { fullName: form.fullName.trim(), phone: form.phone.trim(), email: form.email.trim() || undefined, line1: form.line1.trim(), line2: form.line2.trim() || undefined, city: form.city.trim(), state: form.state.trim(), postalCode: form.postalCode.trim() },
      });
      placed.current = true;
      clearCart();
      toast.show(`Order ${order.orderNumber} placed.`);
      navigate(`/account/orders/${order.id}`, { state: { placed: true }, replace: true });
    } catch (error) {
      setFormError(errorMessage(error));
      if (error instanceof ApiError && error.code === 'insufficient_stock') refresh();
      setBusy(false);
    }
  };

  return (
    <div className="container checkout">
      <h1 className="checkout__title">Checkout</h1>
      <div className="checkout__layout">
        <form className="form checkout__form" onSubmit={submit} noValidate>
          {formError && <p className="alert alert--error" role="alert">{formError}</p>}

          <fieldset className="checkout__section">
            <legend>Contact</legend>
            <div className="form__row form__row--2">
              <Field label="Full name" autoComplete="name" value={form.fullName} onChange={set('fullName')} error={errors.fullName} />
              <Field label="Phone" type="tel" autoComplete="tel" value={form.phone} onChange={set('phone')} error={errors.phone} />
            </div>
            <Field label="Email (for order updates)" type="email" autoComplete="email" value={form.email} onChange={set('email')} error={errors.email} />
          </fieldset>

          <fieldset className="checkout__section">
            <legend>Delivery address</legend>
            <Field label="Address" autoComplete="address-line1" value={form.line1} onChange={set('line1')} error={errors.line1} />
            <Field label="Apartment, landmark (optional)" autoComplete="address-line2" value={form.line2} onChange={set('line2')} />
            <div className="form__row form__row--2">
              <Field label="City" autoComplete="address-level2" value={form.city} onChange={set('city')} error={errors.city} />
              <Field label="State" autoComplete="address-level1" value={form.state} onChange={set('state')} error={errors.state} />
            </div>
            <Field label="PIN code" inputMode="numeric" maxLength={6} autoComplete="postal-code" value={form.postalCode} onChange={set('postalCode')} error={errors.postalCode} />
            <label className="checkbox"><input type="checkbox" checked={form.saveAddress} onChange={(e) => setForm({ ...form, saveAddress: e.target.checked })} /> Save this address for next time</label>
          </fieldset>

          <fieldset className="checkout__section">
            <legend>Payment</legend>
            <label className={`pay-option${payment === 'cod' ? ' pay-option--on' : ''}`}>
              <input type="radio" name="payment" value="cod" checked={payment === 'cod'} onChange={() => setPayment('cod')} />
              <span><strong>Cash on delivery</strong><small>Pay when your order arrives.</small></span>
            </label>
            <label className={`pay-option${payment === 'demo' ? ' pay-option--on' : ''}`}>
              <input type="radio" name="payment" value="demo" checked={payment === 'demo'} onChange={() => setPayment('demo')} />
              <span><strong>Demo payment (simulation)</strong><small>For demonstration only. No card details are collected and no real money moves.</small></span>
            </label>
          </fieldset>

          <button type="submit" className="btn btn--primary" disabled={busy || blocked}>
            {busy ? 'Placing order…' : `Place order${result ? ` · ${formatPrice(result.totals.total)}` : ''}`}
          </button>
        </form>

        <aside className="card checkout__summary" aria-labelledby="order-summary-title">
          <h2 id="order-summary-title" style={{ fontSize: 'var(--text-xl)' }}>Order summary</h2>
          {summary.status === 'loading' && <p className="muted" role="status">Checking prices and stock…</p>}
          {summary.status === 'error' && (
            <div className="stack">
              <p className="alert alert--error" role="alert">{summary.error}</p>
              <button type="button" className="btn btn--outline btn--sm" onClick={refresh}>Try again</button>
            </div>
          )}
          {problems.length > 0 && (
            <div className="alert alert--error" role="alert">
              Some items are no longer available in the quantity you chose. <Link to="/cart" className="text-link">Review your bag</Link>
            </div>
          )}
          <ul className="checkout__lines">
            {cart.items.map((item) => {
              const line = result?.items.find((entry) => entry.key === item.key);
              return (
                <li key={item.key} className="checkout__line">
                  <div className="checkout__thumb"><ImageWithFallback src={item.image.src} srcSet={item.image.srcSet} sizes="64px" alt="" label="" /></div>
                  <div>
                    <p className="checkout__name">{item.name}</p>
                    <p className="muted checkout__meta">{item.size !== 'One Size' ? `${item.size} · ` : ''}{item.colour.name} · Qty {item.quantity}</p>
                    {line && line.issues.length > 0 && <p className="field__error">{line.issues.includes('insufficient_stock') ? `Only ${line.maxQuantity} available.` : 'Unavailable.'}</p>}
                  </div>
                  <p className="checkout__price">{formatPrice((line?.unitPrice ?? item.unitPrice) * item.quantity)}</p>
                </li>
              );
            })}
          </ul>
          {result && (
            <dl className="cart-summary__rows">
              <div><dt>Subtotal</dt><dd>{formatPrice(result.totals.subtotal)}</dd></div>
              <div><dt>Delivery</dt><dd>{result.totals.deliveryCharge === 0 ? 'Free' : formatPrice(result.totals.deliveryCharge)}</dd></div>
              <div className="cart-summary__total"><dt>Total</dt><dd>{formatPrice(result.totals.total)}</dd></div>
            </dl>
          )}
          <p className="muted checkout__note">Free delivery on orders above {formatPrice(BRAND.shipping.freeShippingThreshold)}. Totals are calculated by {BRAND.name}’s server when you place the order.</p>
        </aside>
      </div>
    </div>
  );
}
