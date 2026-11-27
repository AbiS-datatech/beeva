export const formatDate = (iso) =>
  iso ? new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '';

export const formatDateTime = (iso) =>
  iso ? new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : '';

export const PAYMENT_LABELS = { cod: 'Cash on delivery', demo: 'Demo payment (simulation)' };
export const PAYMENT_STATUS_LABELS = { pending: 'Payment due on delivery', paid: 'Paid', demo_paid: 'Demo payment (simulated, no money moved)', cancelled: 'Cancelled' };
