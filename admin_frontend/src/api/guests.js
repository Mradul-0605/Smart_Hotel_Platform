import apiClient from './apiClient';

export const getActiveGuests = () => apiClient.get('/admin/guests/active');
export const searchGuests = (query) => apiClient.get('/admin/guests/search', { params: { query } });
export const createGuest = (data) => apiClient.post('/admin/guests', data);
export const deleteGuest = (id, force = false) => apiClient.delete(`/admin/guests/${id}`, { params: { force } });
export const getGuestHistory = (guestId) => apiClient.get(`/admin/guests/history/${guestId}`);