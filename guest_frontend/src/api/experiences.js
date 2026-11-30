import apiClient from './apiClient';

// POST /api/guest/experiences/:experienceId/execute
export const executeExperience = (experienceId) =>
  apiClient.post(`/guest/experiences/${experienceId}/execute`);
