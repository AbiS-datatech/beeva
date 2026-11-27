import { api } from './apiClient';

export const getReviews = (productId, params) => api.page(`/products/${productId}/reviews`, params);
export const createReview = (productId, review) => api.post(`/products/${productId}/reviews`, review);
export const updateReview = (id, review) => api.put(`/reviews/${id}`, review);
export const deleteReview = (id) => api.delete(`/reviews/${id}`);
