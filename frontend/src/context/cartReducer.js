/**
 * Cart state transitions. Pure functions: no React, no storage.
 * A line is one product in one size and colour; the same variant added twice
 * increases quantity, a different size or colour is a separate line.
 */

export const initialCartState = { items: [] };

/** Returns the next state plus a description of what happened (for user feedback). */
export function computeAdd(state, item, quantity) {
  const existing = state.items.find((line) => line.key === item.key);
  const current = existing ? existing.quantity : 0;

  if (item.maxQty <= 0) return { state, outcome: { ok: false, reason: 'out-of-stock' } };

  const allowed = Math.min(current + quantity, item.maxQty);
  if (allowed <= current) {
    return { state, outcome: { ok: false, reason: 'max-reached', max: item.maxQty } };
  }

  const items = existing
    ? state.items.map((line) =>
        line.key === item.key
          ? { ...line, quantity: allowed, maxQty: item.maxQty, unitPrice: item.unitPrice, originalPrice: item.originalPrice, unavailable: false }
          : line,
      )
    : [...state.items, { ...item, quantity: allowed }];

  return {
    state: { items },
    outcome: { ok: true, quantity: allowed, added: allowed - current, clamped: current + quantity > allowed },
  };
}

export function cartReducer(state, action) {
  switch (action.type) {
    case 'ADD':
      return computeAdd(state, action.item, action.quantity).state;

    case 'SET_QUANTITY':
      return {
        items: state.items.map((line) =>
          line.key === action.key
            ? { ...line, quantity: Math.max(1, Math.min(action.quantity, Math.max(line.maxQty, 1))) }
            : line,
        ),
      };

    case 'REMOVE':
      return { items: state.items.filter((line) => line.key !== action.key) };

    case 'CLEAR':
      return initialCartState;

    // Apply a server validation: fresh = { [key]: { unitPrice?, originalPrice?, maxQty } } (maxQty 0 = unavailable)
    case 'REFRESH':
      return {
        items: state.items.map((line) => {
          const fresh = action.fresh[line.key];
          if (!fresh) return { ...line, unavailable: true, maxQty: 0 };
          const unavailable = fresh.maxQty <= 0;
          return {
            ...line,
            unitPrice: fresh.unitPrice ?? line.unitPrice,
            originalPrice: fresh.unitPrice === undefined ? line.originalPrice : fresh.originalPrice,
            maxQty: fresh.maxQty,
            unavailable,
            quantity: unavailable ? line.quantity : Math.min(line.quantity, fresh.maxQty),
          };
        }),
      };

    case 'HYDRATE':
      return { items: action.items };

    default:
      return state;
  }
}
