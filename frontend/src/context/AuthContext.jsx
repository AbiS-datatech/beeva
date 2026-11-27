import { useCallback, useEffect, useMemo, useState } from 'react';
import { ApiError, onSessionExpired, tokenStore } from '../services/apiClient';
import * as authService from '../services/authService';
import { useToast } from '../hooks/useToast';
import { AuthContextObject } from './AuthContextObject';

/**
 * Signed-in user + JWT (kept in Local Storage). On load it asks the server who the token belongs to,
 * so an expired or revoked token is detected immediately. Roles shown in the UI come from the server;
 * the backend re-checks permissions on every request regardless.
 */
export function AuthProvider({ children }) {
  const toast = useToast();
  const [token, setToken] = useState(() => tokenStore.get());
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState(() => (tokenStore.get() ? 'loading' : 'ready'));

  const clearSession = useCallback(() => {
    authService.logout();
    setToken(null);
    setUser(null);
    setStatus('ready');
  }, []);

  // Restore the session on first load
  useEffect(() => {
    if (!tokenStore.get()) return undefined;
    let cancelled = false;
    authService
      .fetchCurrentUser()
      .then((current) => {
        if (!cancelled) {
          setUser(current);
          setStatus('ready');
        }
      })
      .catch((error) => {
        if (cancelled) return;
        if (error instanceof ApiError && error.status === 401) clearSession();
        else setStatus('ready'); // server unreachable: stay signed out for this view but keep the token
      });
    return () => {
      cancelled = true;
    };
  }, [clearSession]);

  // Expired / invalid token reported by any API call
  useEffect(() => {
    onSessionExpired(() => {
      clearSession();
      toast.show('Your session has expired. Please sign in again.');
    });
    return () => onSessionExpired(null);
  }, [clearSession, toast]);

  const signIn = useCallback(async (credentials) => {
    const current = await authService.login(credentials);
    setToken(tokenStore.get());
    setUser(current);
    setStatus('ready');
    return current;
  }, []);

  const signUp = useCallback(async (details) => {
    const current = await authService.register(details);
    setToken(tokenStore.get());
    setUser(current);
    setStatus('ready');
    return current;
  }, []);

  const signOut = useCallback(() => {
    clearSession();
    toast.show('You have been signed out.');
  }, [clearSession, toast]);

  const saveProfile = useCallback(async (changes) => {
    const updated = await authService.updateProfile(changes);
    setUser(updated);
    return updated;
  }, []);

  const value = useMemo(
    () => ({ user, token, status, isAuthenticated: Boolean(user), isAdmin: user?.role === 'admin', signIn, signUp, signOut, saveProfile }),
    [user, token, status, signIn, signUp, signOut, saveProfile],
  );

  return <AuthContextObject.Provider value={value}>{children}</AuthContextObject.Provider>;
}
