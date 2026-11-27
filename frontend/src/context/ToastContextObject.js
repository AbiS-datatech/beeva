import { createContext } from 'react';

/** Shared context object; the provider lives in ToastContext.jsx and the hook in hooks/useToast.js. */
export const ToastContextObject = createContext(null);
