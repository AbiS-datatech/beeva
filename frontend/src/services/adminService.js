import { api } from './apiClient';
import { invalidateProductCache } from './productService';

/** Admin API (/api/admin/*). The server re-checks the admin role on every call. */

export const getStats = () => api.get('/admin/stats');

export const listProducts = (params) => api.page('/admin/products', params);
export const getProduct = (id) => api.get(`/admin/products/${id}`);
const touch = (promise) => promise.finally(invalidateProductCache);
export const createProduct = (data) => touch(api.post('/admin/products', data));
export const updateProduct = (id, data) => touch(api.put(`/admin/products/${id}`, data));
export const deleteProduct = (id) => touch(api.delete(`/admin/products/${id}`));
export const addVariant = (productId, data) => touch(api.post(`/admin/products/${productId}/variants`, data));
export const updateVariant = (id, data) => touch(api.put(`/admin/variants/${id}`, data));
export const setVariantStock = (id, stockQty) => touch(api.patch(`/admin/variants/${id}/stock`, { stockQty }));
export const deleteVariant = (id) => touch(api.delete(`/admin/variants/${id}`));

export const listCategories = () => api.get('/admin/categories');
export const createCategory = (data) => touch(api.post('/admin/categories', data));
export const updateCategory = (id, data) => touch(api.put(`/admin/categories/${id}`, data));
export const deleteCategory = (id) => touch(api.delete(`/admin/categories/${id}`));
export const listCollections = () => api.get('/collections', undefined, { auth: false });

export const listOrders = (params) => api.page('/admin/orders', params);
export const updateOrderStatus = (id, status, note) => api.patch(`/admin/orders/${id}/status`, { status, note });
export const listCustomers = (params) => api.page('/admin/customers', params);
export const listReviews = (params) => api.page('/admin/reviews', params);
export const deleteReview = (id) => api.delete(`/admin/reviews/${id}`);
