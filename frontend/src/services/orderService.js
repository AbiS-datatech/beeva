import { api } from './apiClient';

/** Cart lines identify variants by id (or product + size + colour for older saved carts). Prices are never sent. */
export const toRequestItems = (items) =>
  items.map((item) => ({
    key: item.key,
    quantity: item.quantity,
    ...(item.variantId ? { variantId: item.variantId } : { productId: item.productId, size: item.size, colour: item.colour.name }),
  }));

export const validateCart = (items) => api.post('/cart/validate', { items: toRequestItems(items) }, { auth: false });

export const placeOrder = ({ items, shipping, paymentMethod, saveAddress }) =>
  api.post('/orders', { items: toRequestItems(items), shipping, paymentMethod, saveAddress });

export const listOrders = (params) => api.page('/orders', params);
export const getOrder = (id) => api.get(`/orders/${id}`);
export const cancelOrder = (id, reason) => api.patch(`/orders/${id}/cancel`, reason ? { reason } : {});
