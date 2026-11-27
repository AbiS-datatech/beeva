import { useContext } from 'react';
import { CartContextObject } from '../context/CartContextObject';

export function useCart() {
  const context = useContext(CartContextObject);
  if (!context) throw new Error('useCart must be used inside its provider');
  return context;
}

export default useCart;
