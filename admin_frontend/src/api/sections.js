import apiClient from './apiClient';

export const getSectionsByRoom = (roomId) => apiClient.get(`/admin/sections/room/${roomId}`);
export const createSection = (data) => apiClient.post('/admin/sections', data);
export const updateSection = (id, data) => apiClient.put(`/admin/sections/${id}`, data);
export const deleteSection = (id) => apiClient.delete(`/admin/sections/${id}`);