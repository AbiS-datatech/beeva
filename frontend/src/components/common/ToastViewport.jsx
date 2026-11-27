import { Link } from 'react-router-dom';
import { X } from 'lucide-react';
import './ToastViewport.css';

/** Live region that shows toast messages (rendered by ToastProvider). */
export default function ToastViewport({ toasts, onDismiss }) {
  return (
    <div className="toast-viewport" role="status" aria-live="polite">
      {toasts.map((toast) => (
        <div key={toast.id} className="toast">
          <p className="toast__message">{toast.message}</p>
          {toast.to && (
            <Link to={toast.to} className="toast__action" onClick={() => onDismiss(toast.id)}>
              {toast.actionLabel}
            </Link>
          )}
          <button type="button" className="toast__close" aria-label="Dismiss message" onClick={() => onDismiss(toast.id)}>
            <X size={16} strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
      ))}
    </div>
  );
}
