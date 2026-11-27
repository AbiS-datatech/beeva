import { useCallback, useEffect, useMemo, useReducer, useRef } from 'react';
import { WISHLIST_STORAGE_KEY, addRemote, loadWishlist, mergeGuestWishlist, removeRemote, saveWishlist } from '../services/wishlistService';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { wishlistReducer } from './wishlistReducer';
import { WishlistContextObject } from './WishlistContextObject';


/** Wishlist state for the whole app (guest list in Local Storage). `initialEntries` is for tests. */
export function WishlistProvider({ children, initialEntries }) {
  const [state, dispatch] = useReducer(wishlistReducer, undefined, () => ({
    entries: initialEntries ?? loadWishlist(),
  }));
  const stateRef = useRef(state);
  const { token } = useAuth();
  const toast = useToast();
  const previousToken = useRef(token);
  const tokenRef = useRef(token);
  const syncingRef = useRef(false);
  const pendingRef = useRef([]);

  useEffect(() => {
    stateRef.current = state;
    saveWishlist(state.entries);
  }, [state]);

  useEffect(() => {
    tokenRef.current = token;
  }, [token]);

  useEffect(() => {
    const onStorage = (event) => {
      if (event.key === WISHLIST_STORAGE_KEY) dispatch({ type: 'HYDRATE', entries: loadWishlist() });
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // Signing in: merge the guest list into the account list. Signing out: clear it (shared-device privacy).
  useEffect(() => {
    if (!token) {
      if (previousToken.current) dispatch({ type: 'CLEAR' });
      previousToken.current = token;
      return undefined;
    }
    previousToken.current = token;
    let cancelled = false;
    syncingRef.current = true;
    pendingRef.current = [];
    mergeGuestWishlist(stateRef.current.entries)
      .then((entries) => {
        if (cancelled) return;
        dispatch({ type: 'HYDRATE', entries });
        // Hearts clicked while the merge was running are re-applied on top of the merged list, so none is lost
        const clicked = pendingRef.current;
        pendingRef.current = [];
        syncingRef.current = false;
        clicked.forEach((id) => {
          const nowSaved = entries.some((entry) => entry.id === id);
          dispatch({ type: 'TOGGLE', id, addedAt: new Date().toISOString() });
          (nowSaved ? removeRemote(id) : addRemote(id)).catch(() => toast.show('We could not update your wishlist. Please try again.'));
        });
      })
      .catch(() => {
        syncingRef.current = false;
        pendingRef.current = [];
        if (!cancelled) toast.show('We could not sync your wishlist right now. Your saved items are still on this device.');
      });
    return () => {
      cancelled = true;
      syncingRef.current = false;
    };
  }, [token, toast]);

  const ids = useMemo(() => new Set(state.entries.map((entry) => entry.id)), [state.entries]);

  /** Adds or removes a product. Returns true when the product is now in the wishlist. */
  const toggle = useCallback(
    (id) => {
      const willBeSaved = !stateRef.current.entries.some((entry) => entry.id === id);
      dispatch({ type: 'TOGGLE', id, addedAt: new Date().toISOString() });
      if (tokenRef.current && syncingRef.current) {
        pendingRef.current.push(id); // replayed once the login merge has finished
      } else if (tokenRef.current) {
        const sync = willBeSaved ? addRemote(id) : removeRemote(id);
        sync.catch(() => {
          dispatch({ type: 'TOGGLE', id, addedAt: new Date().toISOString() }); // undo: the server did not save it
          toast.show('We could not update your wishlist. Please try again.');
        });
      }
      return willBeSaved;
    },
    [toast],
  );

  const remove = useCallback((id) => dispatch({ type: 'REMOVE', id }), []);
  const clear = useCallback(() => dispatch({ type: 'CLEAR' }), []);
  const has = useCallback((id) => ids.has(id), [ids]);

  const value = useMemo(
    () => ({ entries: state.entries, count: state.entries.length, has, toggle, remove, clear }),
    [state.entries, has, toggle, remove, clear],
  );

  return <WishlistContextObject.Provider value={value}>{children}</WishlistContextObject.Provider>;
}
