import { createContext } from 'react';

/** Shared context object; the provider lives in CartContext.jsx and the hook in hooks/useCart.js. */
export const CartContextObject = createContext(null);
