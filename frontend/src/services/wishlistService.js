import { api, ApiError } from './apiClient';

/**
 * Wishlist persistence and sync.
 *
 * Guests keep their wishlist in Local Storage. After login the guest ids are merged into the
 * account wishlist (wishlist_items) with POST /api/wishlist/merge, so nothing saved before
 * signing in is lost; signed-in changes then go to the API.
 */

export const WISHLIST_STORAGE_KEY = 'beeva.wishlist.v1';

const isValidEntry = (entry) => entry && Number.isInteger(entry.id) && typeof entry.addedAt === 'string';

export function loadWishlist() {
  if (typeof window === 'undefined') return [];
  try {
    const parsed = JSON.parse(window.localStorage.getItem(WISHLIST_STORAGE_KEY) ?? '[]');
    if (!Array.isArray(parsed)) return [];
    const seen = new Set();
    return parsed.filter(isValidEntry).filter((entry) => !seen.has(entry.id) && seen.add(entry.id));
  } catch {
    return [];
  }
}

export function saveWishlist(entries) {
  try {
    window.localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // Storage may be blocked; the wishlist still works for this visit.
  }
}

const fromServer = (snapshot) => snapshot.items.map((item) => ({ id: item.productId, addedAt: item.addedAt }));

/** Merges guest ids into the account wishlist and returns the full account list as entries. */
export async function mergeGuestWishlist(localEntries) {
  return fromServer(await api.post('/wishlist/merge', { productIds: localEntries.map((entry) => entry.id) }));
}

export async function addRemote(productId) {
  return fromServer(await api.post('/wishlist', { productId }));
}

export async function removeRemote(productId) {
  try {
    return fromServer(await api.delete(`/wishlist/${productId}`));
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null; // already gone: nothing to undo
    throw error;
  }
}
