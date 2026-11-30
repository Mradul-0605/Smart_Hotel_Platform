import apiClient from './apiClient';

export const getRoomsByFloor = (floorId) => apiClient.get(`/admin/rooms/floor/${floorId}`);
export const createRoom = (data) => apiClient.post('/admin/rooms', data);
export const updateRoom = (id, data) => apiClient.put(`/admin/rooms/${id}`, data);
export const deleteRoom = (id) => apiClient.delete(`/admin/rooms/${id}`);