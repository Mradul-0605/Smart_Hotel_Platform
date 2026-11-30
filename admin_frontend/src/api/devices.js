import apiClient from './apiClient';

export const getDevicesByRoom = (roomId) => apiClient.get(`/admin/devices/room/${roomId}`);
export const createDevice = (data) => apiClient.post('/admin/devices', data);
export const updateDevice = (id, data) => apiClient.put(`/admin/devices/${id}`, data);
export const deleteDevice = (id) => apiClient.delete(`/admin/devices/${id}`);
export const controlDevice = (id, action, value) =>
  apiClient.post(`/admin/devices/${id}/control`, {
    action,
    ...(value !== undefined ? { value } : {}),
  });
export const syncDevice = (id) => apiClient.post(`/admin/devices/${id}/sync`);
export const syncRoomDevices = (roomId) => apiClient.post(`/admin/devices/sync/room/${roomId}`);