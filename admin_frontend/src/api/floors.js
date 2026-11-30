import apiClient from './apiClient';

export const getFloors = () => apiClient.get('/admin/floors');
export const createFloor = (data) => apiClient.post('/admin/floors', data);
export const updateFloor = (id, data) => apiClient.put(`/admin/floors/${id}`, data);
export const deleteFloor = (id) => apiClient.delete(`/admin/floors/${id}`);