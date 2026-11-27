import { useCallback, useMemo, useState } from 'react';
import ToastViewport from '../components/common/ToastViewport';
import { ToastContextObject } from './ToastContextObject';

const VISIBLE_MS = 4000;
let nextId = 1;

/** Short confirmation messages. options: { to, actionLabel } adds a link, e.g. "View bag". */
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => setToasts((current) => current.filter((toast) => toast.id !== id)), []);

  const show = useCallback(
    (message, options = {}) => {
      const id = nextId++;
      setToasts((current) => [...current.slice(-2), { id, message, ...options }]);
      setTimeout(() => dismiss(id), VISIBLE_MS);
    },
    [dismiss],
  );

  const value = useMemo(() => ({ show, dismiss }), [show, dismiss]);

  return (
    <ToastContextObject.Provider value={value}>
      {children}
      <ToastViewport toasts={toasts} onDismiss={dismiss} />
    </ToastContextObject.Provider>
  );
}
