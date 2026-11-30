import apiClient from './apiClient';

export const getExperiences = () => apiClient.get('/admin/experiences');
export const getExperiencesByRoom = (roomId) => apiClient.get(`/admin/experiences/room/${roomId}`);
export const createExperience = (data) => apiClient.post('/admin/experiences', data);
export const updateExperience = (id, data) => apiClient.put(`/admin/experiences/${id}`, data);
export const deleteExperience = (id) => apiClient.delete(`/admin/experiences/${id}`);
export const addAction = (experienceId, data) => apiClient.post(`/admin/experiences/${experienceId}/actions`, data);
export const removeAction = (experienceId, actionId) => apiClient.delete(`/admin/experiences/${experienceId}/actions/${actionId}`);
export const assignExperience = (experienceId, roomId) => apiClient.post(`/admin/experiences/${experienceId}/assign`, { roomId });
export const unassignExperience = (experienceId, roomId) => apiClient.delete(`/admin/experiences/${experienceId}/unassign/${roomId}`);
export const executeExperienceAdmin = (experienceId, roomId) => apiClient.post(`/admin/experiences/${experienceId}/execute/${roomId}`);