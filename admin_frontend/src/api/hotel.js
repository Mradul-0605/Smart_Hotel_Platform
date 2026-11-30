import apiClient from './apiClient';

export const getHotel = () => apiClient.get('/admin/hotel');
export const updateHotel = (data) => apiClient.put('/admin/hotel', data);