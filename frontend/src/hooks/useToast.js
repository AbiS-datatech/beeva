import { useContext } from 'react';
import { ToastContextObject } from '../context/ToastContextObject';

export function useToast() {
  const context = useContext(ToastContextObject);
  if (!context) throw new Error('useToast must be used inside its provider');
  return context;
}

export default useToast;
