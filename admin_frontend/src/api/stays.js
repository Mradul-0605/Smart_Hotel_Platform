import apiClient from './apiClient';

export const checkin = (data) => apiClient.post('/admin/guests/checkin', data);
export const checkout = (stayId) => apiClient.post(`/admin/guests/checkout/${stayId}`);
export const extendStay = (stayId, newCheckOut) => apiClient.post(`/admin/guests/extend/${stayId}`, { newCheckOut });
export const transferRoom = (stayId, newRoomId) => apiClient.post(`/admin/guests/transfer/${stayId}`, { newRoomId });