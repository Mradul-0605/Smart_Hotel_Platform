import apiClient from './apiClient';

export const adminLogin = (email, password) => {
  return apiClient.post('/auth/admin/login', { email, password });
};