import { useCallback, useEffect, useMemo, useReducer, useRef } from 'react';
import {
  CART_STORAGE_KEY,
  buildCartItem,
  calculateTotals,
  getVariant,
  loadCart,
  saveCart,
  lineKey,
} from '../services/cartService';
import { cartReducer, computeAdd } from './cartReducer';
import { CartContextObject } from './CartContextObject';


/** Cart state for the whole app, persisted to Local Storage. `initialItems` is for tests. */
export function CartProvider({ children, initialItems }) {
  const [state, dispatch] = useReducer(cartReducer, undefined, () => ({ items: initialItems ?? loadCart() }));
  const stateRef = useRef(state);

  // Persist every change
  useEffect(() => {
    stateRef.current = state;
    saveCart(state.items);
  }, [state]);

  // Keep other open tabs in step
  useEffect(() => {
    const onStorage = (event) => {
      if (event.key === CART_STORAGE_KEY) dispatch({ type: 'HYDRATE', items: loadCart() });
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  /** Adds `quantity` of a variant. Returns { ok, reason?, quantity?, added?, clamped?, max? }. */
  const addItem = useCallback((product, size, colourName, quantity = 1) => {
    const variant = getVariant(product, size, colourName);
    if (!variant) return { ok: false, reason: 'invalid-variant' };
    const item = buildCartItem(product, variant);
    const { outcome } = computeAdd(stateRef.current, item, quantity);
    dispatch({ type: 'ADD', item, quantity });
    return outcome;
  }, []);

  const setQuantity = useCallback((key, quantity) => dispatch({ type: 'SET_QUANTITY', key, quantity }), []);
  const removeItem = useCallback((key) => dispatch({ type: 'REMOVE', key }), []);
  const clearCart = useCallback(() => dispatch({ type: 'CLEAR' }), []);

  /** Applies the server's answer from POST /api/cart/validate: current prices, stock limits and availability. */
  const applyServerValidation = useCallback((lines) => {
    const fresh = {};
    lines.forEach((line) => {
      if (!line.key) return;
      fresh[line.key] = line.unitPrice === undefined
        ? { maxQty: 0 }
        : { unitPrice: line.unitPrice, originalPrice: line.originalPrice, maxQty: line.maxQuantity };
    });
    dispatch({ type: 'REFRESH', fresh });
  }, []);

  const quantityInCart = useCallback(
    (productId, size, colourName) =>
      state.items.find((line) => line.key === lineKey(productId, size, colourName))?.quantity ?? 0,
    [state.items],
  );

  const value = useMemo(() => {
    const totals = calculateTotals(state.items);
    return {
      items: state.items,
      ...totals,
      addItem,
      setQuantity,
      removeItem,
      clearCart,
      applyServerValidation,
      quantityInCart,
    };
  }, [state.items, addItem, setQuantity, removeItem, clearCart, applyServerValidation, quantityInCart]);

  return <CartContextObject.Provider value={value}>{children}</CartContextObject.Provider>;
}
