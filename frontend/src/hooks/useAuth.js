import { useContext } from 'react';
import { AuthContextObject } from '../context/AuthContextObject';

export function useAuth() {
  const context = useContext(AuthContextObject);
  if (!context) throw new Error('useAuth must be used inside its provider');
  return context;
}

export default useAuth;
