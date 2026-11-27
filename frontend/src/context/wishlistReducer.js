/** Wishlist state: unique products, newest last. Entries are { id, addedAt }. */

export const initialWishlistState = { entries: [] };

export function wishlistReducer(state, action) {
  switch (action.type) {
    case 'TOGGLE': {
      const exists = state.entries.some((entry) => entry.id === action.id);
      return {
        entries: exists
          ? state.entries.filter((entry) => entry.id !== action.id)
          : [...state.entries, { id: action.id, addedAt: action.addedAt }],
      };
    }
    case 'REMOVE':
      return { entries: state.entries.filter((entry) => entry.id !== action.id) };
    case 'CLEAR':
      return initialWishlistState;
    case 'HYDRATE':
      return { entries: action.entries };
    default:
      return state;
  }
}
