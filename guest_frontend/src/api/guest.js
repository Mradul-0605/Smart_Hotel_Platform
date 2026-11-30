import apiClient from './apiClient';
import { ENDPOINTS } from '../constants/endpoints';

export const getSession = () =>
  apiClient.get(ENDPOINTS.GUEST.SESSION);

export const getLayout = () =>
  apiClient.get(ENDPOINTS.GUEST.LAYOUT);

export const getExperiences = () =>
  apiClient.get(ENDPOINTS.GUEST.EXPERIENCES);

export const lightingMasterControl = (action, value) =>
  apiClient.post(ENDPOINTS.LIGHTING_MASTER_CONTROL, { action, value });

export const sendNotification = (type, message) =>
  apiClient.post(ENDPOINTS.GUEST.NOTIFICATION, { type, message });