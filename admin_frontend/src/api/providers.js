import apiClient from './apiClient';

export const getProviders = () => apiClient.get('/admin/providers');
export const createProvider = (data) => apiClient.post('/admin/providers', data);
export const updateProvider = (id, data) => apiClient.put(`/admin/providers/${id}`, data);
export const deleteProvider = (id) => apiClient.delete(`/admin/providers/${id}`);
export const discoverProvider = (id) => apiClient.post(`/admin/providers/${id}/discover`);
export const healthCheck = (id) => apiClient.post(`/admin/providers/${id}/health`);
export const reconnectProvider = (id) => apiClient.post(`/admin/providers/${id}/reconnect`);
export const reinitializeAll = () => apiClient.post('/admin/providers/reinitialize');
export const autoDiscoverAll = () => apiClient.post('/admin/providers/auto-discover');