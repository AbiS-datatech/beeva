import { useContext } from 'react';
import { WishlistContextObject } from '../context/WishlistContextObject';

export function useWishlist() {
  const context = useContext(WishlistContextObject);
  if (!context) throw new Error('useWishlist must be used inside its provider');
  return context;
}

export default useWishlist;
