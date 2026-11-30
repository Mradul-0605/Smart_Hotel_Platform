import apiClient from './apiClient';

export const getNotifications = (params) => apiClient.get('/admin/notifications', { params });
export const createNotification = (data) => apiClient.post('/admin/notifications', data);
export const markRead = (id) => apiClient.put(`/admin/notifications/${id}/read`);
export const markAllRead = () => apiClient.put('/admin/notifications/read-all');
export const deleteNotification = (id) => apiClient.delete(`/admin/notifications/${id}`);
export const getUnreadCount = () => apiClient.get('/admin/notifications/unread-count');